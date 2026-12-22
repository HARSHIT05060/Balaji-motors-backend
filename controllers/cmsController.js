const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, AppError } = require('../utils/apiResponse');
const { WebsiteSetting, NavigationMenu, AdminUser, ActivityLog, Blog, Product } = require('../models');
const { setPricesShown } = require('../middleware/hidePrices');
const { buildProductSeo } = require('../utils/productSeo');
const { logActivity } = require('../utils/activityLogger');
const { slugify } = require('../utils/slugify');
const { parsePagination, buildPaginationMeta, escapeRegex } = require('../utils/queryBuilder');

// --- SETTINGS ---
async function refreshAllProductSeo() {
  const products = await Product.find({ 'seo.auto': { $ne: false } }).lean();
  for (const p of products) {
    const seo = await buildProductSeo(p);
    await Product.updateOne({ _id: p._id }, { $set: { seo } });
  }
}

const getSettings = asyncHandler(async (req, res) => {
  let settings = await WebsiteSetting.findOne({ key: 'global' });
  if (!settings) {
    settings = await WebsiteSetting.create({ key: 'global' });
  }
  return sendSuccess(res, settings, 'Settings retrieved');
});

const updateSettings = asyncHandler(async (req, res) => {
  const payload = { ...req.body };
  delete payload.key;
  if (payload.smtpConfig && !payload.smtpConfig.pass) {
    const existing = await WebsiteSetting.findOne({ key: 'global' }).select('+smtpConfig.pass');
    if (existing?.smtpConfig?.pass) {
      payload.smtpConfig.pass = existing.smtpConfig.pass;
    }
  }
  const before = 'showPrices' in payload ? await WebsiteSetting.findOne({ key: 'global' }).select('showPrices').lean() : null;
  const settings = await WebsiteSetting.findOneAndUpdate(
    { key: 'global' },
    { $set: payload },
    { new: true, upsert: true, runValidators: true }
  );
  if (before && !!before.showPrices !== !!settings.showPrices) {
    setPricesShown(settings.showPrices);
    await refreshAllProductSeo(); // titles and descriptions mention the price only while it is shown
  }
  await logActivity({ req, action: 'UPDATE', module: 'Settings', targetLabel: before ? `Prices on website: ${settings.showPrices ? 'shown' : 'hidden'}` : 'Website Settings' });
  return sendSuccess(res, settings, 'Website settings updated successfully');
});

// --- NAVIGATION ---
const listMenus = asyncHandler(async (req, res) => {
  const menus = await NavigationMenu.find().sort({ location: 1 });
  return sendSuccess(res, menus, 'Navigation menus retrieved');
});

const upsertMenu = asyncHandler(async (req, res) => {
  const { location } = req.params;
  if (!['header', 'footer_quick', 'footer_legal'].includes(location)) {
    throw new AppError('Invalid menu location', 400);
  }
  const menu = await NavigationMenu.findOneAndUpdate(
    { location },
    { $set: { title: req.body.title || location, items: req.body.items || [] } },
    { new: true, upsert: true, runValidators: true }
  );
  await logActivity({ req, action: 'UPDATE', module: 'Navigation', targetLabel: location });
  return sendSuccess(res, menu, 'Navigation menu saved');
});

// --- ADMIN USERS ---
const listAdminUsers = asyncHandler(async (req, res) => {
  const users = await AdminUser.find().sort({ createdAt: -1 }).select('-password');
  return sendSuccess(res, users, 'Admin users retrieved');
});

const createAdminUser = asyncHandler(async (req, res) => {
  const { name, email, password, role, phone, isActive } = req.body;
  if (!name || !email || !password) {
    throw new AppError('Name, email, and password are required', 400);
  }
  if (String(password).length < 6) {
    throw new AppError('Password must be at least 6 characters', 400);
  }
  const user = await AdminUser.create({ name, email, password, role, phone, isActive });
  await logActivity({ req, action: 'CREATE', module: 'AdminUsers', targetId: user._id, targetLabel: user.email });
  return sendSuccess(res, user.toSafeJSON(), 'Admin user created', 201);
});

const updateAdminUser = asyncHandler(async (req, res) => {
  const user = await AdminUser.findById(req.params.id);
  if (!user) throw new AppError('Admin user not found', 404);
  const { name, email, password, role, phone, isActive } = req.body;
  if (name !== undefined) user.name = name;
  if (email !== undefined) user.email = email;
  if (role !== undefined) user.role = role;
  if (phone !== undefined) user.phone = phone;
  if (isActive !== undefined) user.isActive = isActive;
  if (password && String(password).trim().length >= 6) {
    user.password = password;
  }
  await user.save();
  await logActivity({ req, action: 'UPDATE', module: 'AdminUsers', targetId: user._id, targetLabel: user.email });
  return sendSuccess(res, user.toSafeJSON(), 'Admin user updated');
});

const deleteAdminUser = asyncHandler(async (req, res) => {
  if (String(req.admin._id) === String(req.params.id)) {
    throw new AppError('You cannot delete your own account', 400);
  }
  const user = await AdminUser.findByIdAndDelete(req.params.id);
  if (!user) throw new AppError('Admin user not found', 404);
  await logActivity({ req, action: 'DELETE', module: 'AdminUsers', targetId: user._id, targetLabel: user.email });
  return sendSuccess(res, { id: user._id }, 'Admin user deleted');
});

// --- ACTIVITY LOGS ---
const listActivityLogs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = {};
  if (req.query.module) filter.module = req.query.module;
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ adminName: rx }, { action: rx }, { module: rx }, { targetLabel: rx }, { details: rx }];
  }
  const [logs, total] = await Promise.all([
    ActivityLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    ActivityLog.countDocuments(filter)
  ]);
  return sendSuccess(res, logs, 'Activity logs retrieved', 200, buildPaginationMeta(total, page, limit));
});

// --- BLOGS ---
const listBlogs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.category) filter.category = req.query.category;
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ title: rx }, { excerpt: rx }, { authorName: rx }];
  }
  const [items, total] = await Promise.all([
    Blog.find(filter).populate('category', 'name slug').sort({ createdAt: -1 }).skip(skip).limit(limit),
    Blog.countDocuments(filter)
  ]);
  return sendSuccess(res, items, 'Blogs retrieved', 200, buildPaginationMeta(total, page, limit));
});

const getBlog = asyncHandler(async (req, res) => {
  const blog = await Blog.findById(req.params.id).populate('category', 'name slug');
  if (!blog) throw new AppError('Blog not found', 404);
  return sendSuccess(res, blog, 'Blog retrieved');
});

const createBlog = asyncHandler(async (req, res) => {
  const data = { ...req.body };
  data.slug = slugify(data.slug || data.title);
  if (data.status === 'published' && !data.publishedAt) data.publishedAt = new Date();
  const blog = await Blog.create(data);
  await logActivity({ req, action: 'CREATE', module: 'Blogs', targetId: blog._id, targetLabel: blog.title });
  return sendSuccess(res, blog, 'Blog created', 201);
});

const updateBlog = asyncHandler(async (req, res) => {
  const data = { ...req.body };
  if (data.slug) data.slug = slugify(data.slug);
  if (data.status === 'published' && !data.publishedAt) data.publishedAt = new Date();
  const blog = await Blog.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true });
  if (!blog) throw new AppError('Blog not found', 404);
  await logActivity({ req, action: 'UPDATE', module: 'Blogs', targetId: blog._id, targetLabel: blog.title });
  return sendSuccess(res, blog, 'Blog updated');
});

const deleteBlog = asyncHandler(async (req, res) => {
  const blog = await Blog.findByIdAndDelete(req.params.id);
  if (!blog) throw new AppError('Blog not found', 404);
  await logActivity({ req, action: 'DELETE', module: 'Blogs', targetId: blog._id, targetLabel: blog.title });
  return sendSuccess(res, { id: blog._id }, 'Blog deleted');
});

module.exports = {
  getSettings,
  updateSettings,
  listMenus,
  upsertMenu,
  listAdminUsers,
  createAdminUser,
  updateAdminUser,
  deleteAdminUser,
  listActivityLogs,
  listBlogs,
  getBlog,
  createBlog,
  updateBlog,
  deleteBlog
};
