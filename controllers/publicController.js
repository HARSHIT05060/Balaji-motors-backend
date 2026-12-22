const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const {
  Banner,
  HomepageSection,
  Category,
  Brand,
  Product,
  Feature,
  Testimonial,
  Gallery,
  FAQ,
  Blog,
  BlogCategory,
  WebsitePage,
  NavigationMenu,
  WebsiteSetting
} = require('../models');
const { parsePagination, buildPaginationMeta, escapeRegex } = require('../utils/queryBuilder');

const activeScheduleFilter = () => {
  const now = new Date();
  return {
    $and: [
      { $or: [{ startDate: null }, { startDate: { $exists: false } }, { startDate: { $lte: now } }] },
      { $or: [{ endDate: null }, { endDate: { $exists: false } }, { endDate: { $gte: now } }] }
    ]
  };
};

const sanitizePublicSettings = (doc) => {
  if (!doc) return {};
  const obj = doc.toObject ? doc.toObject() : { ...doc };
  delete obj.smtpConfig;
  return obj;
};

const getVisibleCategories = async () => {
  const categories = await Category.find({ isActive: true }).sort({ displayOrder: 1, name: 1 }).lean();
  const counts = await Product.aggregate([
    { $match: { status: 'published' } },
    { $group: { _id: '$category', count: { $sum: 1 } } }
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
  return categories
    .map((c) => ({ ...c, productCount: countMap.get(String(c._id)) || 0 }))
    .filter((c) => c.productCount > 0 || c.showWhenEmpty);
};

const getHomeData = asyncHandler(async (req, res) => {
  const [
    sections,
    heroBanners,
    promoBanners,
    categories,
    featuredProducts,
    allPublishedVehicles,
    features,
    testimonials,
    gallery,
    faqs,
    blogs,
    settings,
    menus
  ] = await Promise.all([
    HomepageSection.find({ isEnabled: true, ...activeScheduleFilter() })
      .populate({
        path: 'productIds',
        match: { status: 'published' },
        populate: [
          { path: 'category', select: 'name slug' },
          { path: 'brand', select: 'name slug' },
          { path: 'variants', match: { status: 'active' }, options: { sort: { sortOrder: 1 } } }
        ]
      })
      .sort({ displayOrder: 1 })
      .lean(),
    Banner.find({ placement: 'hero', status: 'published', ...activeScheduleFilter() })
      .sort({ displayOrder: 1 })
      .lean(),
    Banner.find({ placement: 'promo', status: 'published', ...activeScheduleFilter() })
      .sort({ displayOrder: 1 })
      .lean(),
    getVisibleCategories(),
    Product.find({ status: 'published', featured: true })
      .populate('category', 'name slug')
      .populate('brand', 'name slug')
      .populate({ path: 'variants', match: { status: 'active' }, options: { sort: { sortOrder: 1 } } })
      .sort({ sortOrder: 1, createdAt: -1 })
      .limit(12)
      .lean(),
    Product.find({ status: 'published', productType: 'vehicle' })
      .populate('category', 'name slug')
      .populate('brand', 'name slug')
      .populate({ path: 'variants', match: { status: 'active' }, options: { sort: { sortOrder: 1 } } })
      .sort({ featured: -1, sortOrder: 1, createdAt: -1 })
      .limit(12)
      .lean(),
    Feature.find({ isActive: true }).sort({ sortOrder: 1 }).lean(),
    Testimonial.find({ status: 'approved' }).sort({ displayOrder: 1, createdAt: -1 }).limit(12).lean(),
    Gallery.find({ isActive: true }).sort({ sortOrder: 1, createdAt: -1 }).limit(12).lean(),
    FAQ.find({ isActive: true }).sort({ sortOrder: 1 }).limit(12).lean(),
    Blog.find({ status: 'published' }).populate('category', 'name slug').sort({ publishedAt: -1, createdAt: -1 }).limit(3).lean(),
    WebsiteSetting.findOne({ key: 'global' }),
    NavigationMenu.find().lean()
  ]);

  return sendSuccess(res, {
    sections,
    heroBanners,
    promoBanners,
    categories,
    featuredProducts: featuredProducts.length ? featuredProducts : allPublishedVehicles.slice(0, 6),
    showcaseProducts: allPublishedVehicles,
    features,
    testimonials,
    gallery,
    faqs,
    blogs,
    settings: sanitizePublicSettings(settings),
    menus
  }, 'Homepage data retrieved');
});

const getSettings = asyncHandler(async (req, res) => {
  const [settings, menus, categories] = await Promise.all([
    WebsiteSetting.findOne({ key: 'global' }),
    NavigationMenu.find().lean(),
    getVisibleCategories()
  ]);
  return sendSuccess(res, {
    settings: sanitizePublicSettings(settings),
    menus,
    categories
  }, 'Site settings retrieved');
});

const getBanners = asyncHandler(async (req, res) => {
  const filter = { status: 'published', ...activeScheduleFilter() };
  if (req.query.placement) filter.placement = req.query.placement;
  const banners = await Banner.find(filter).sort({ displayOrder: 1 }).lean();
  return sendSuccess(res, banners, 'Banners retrieved');
});

const getCategories = asyncHandler(async (req, res) => {
  const categories = await getVisibleCategories();
  return sendSuccess(res, categories, 'Categories retrieved');
});

const getBrands = asyncHandler(async (req, res) => {
  const brands = await Brand.find({ isActive: true }).sort({ name: 1 }).lean();
  return sendSuccess(res, brands, 'Brands retrieved');
});

const getProducts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = { status: 'published' };

  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ name: rx }, { shortDescription: rx }, { sku: rx }];
  }
  if (req.query.productType) {
    filter.productType = req.query.productType;
  }
  if (req.query.category) {
    const cat = await Category.findOne({ slug: req.query.category }).select('_id');
    if (cat) {
      filter.category = cat._id;
    } else if (/^[a-f\d]{24}$/i.test(req.query.category)) {
      filter.category = req.query.category;
    } else {
      return sendSuccess(res, [], 'Products retrieved', 200, buildPaginationMeta(0, page, limit));
    }
  }
  if (req.query.brand) {
    const br = await Brand.findOne({ slug: req.query.brand }).select('_id');
    if (br) {
      filter.brand = br._id;
    } else if (/^[a-f\d]{24}$/i.test(req.query.brand)) {
      filter.brand = req.query.brand;
    }
  }
  if (req.query.minPrice || req.query.maxPrice) {
    filter['pricing.startingPrice'] = {};
    if (req.query.minPrice) filter['pricing.startingPrice'].$gte = Number(req.query.minPrice);
    if (req.query.maxPrice) filter['pricing.startingPrice'].$lte = Number(req.query.maxPrice);
  }
  if (req.query.minRange) {
    filter['keySpecs.rangeKm'] = { $gte: Number(req.query.minRange) };
  }
  if (req.query.minSpeed) {
    filter['keySpecs.maxSpeed'] = { $gte: Number(req.query.minSpeed) };
  }
  if (req.query.batteryType) {
    filter['keySpecs.batteryType'] = new RegExp(escapeRegex(req.query.batteryType), 'i');
  }
  if (req.query.featured === 'true') filter.featured = true;

  let sort = { featured: -1, sortOrder: 1, createdAt: -1 };
  if (req.query.sort === 'latest') sort = { createdAt: -1 };
  if (req.query.sort === 'price_asc') sort = { 'pricing.startingPrice': 1 };
  if (req.query.sort === 'price_desc') sort = { 'pricing.startingPrice': -1 };
  if (req.query.sort === 'popular') sort = { isPopular: -1, featured: -1, createdAt: -1 };
  if (req.query.sort === 'range_desc') sort = { 'keySpecs.rangeKm': -1 };

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug')
      .populate('brand', 'name slug')
      .populate({ path: 'variants', match: { status: 'active' }, options: { sort: { sortOrder: 1 } } })
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter)
  ]);

  return sendSuccess(res, products, 'Products retrieved', 200, buildPaginationMeta(total, page, limit));
});

const getProductBySlug = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug, status: 'published' })
    .populate('category', 'name slug description')
    .populate('brand', 'name slug logo')
    .populate({ path: 'variants', match: { status: 'active' }, options: { sort: { sortOrder: 1 } } })
    .lean();

  if (!product) {
    return sendError(res, 'Vehicle or product not found', 404);
  }

  const related = await Product.find({
    status: 'published',
    _id: { $ne: product._id },
    $or: [{ category: product.category?._id }, { productType: product.productType }]
  })
    .populate('category', 'name slug')
    .populate({ path: 'variants', match: { status: 'active' }, options: { sort: { sortOrder: 1 } } })
    .limit(4)
    .lean();

  return sendSuccess(res, { product, related }, 'Product details retrieved');
});

const compareProducts = asyncHandler(async (req, res) => {
  const raw = req.query.ids || req.query.slugs || '';
  const tokens = String(raw).split(',').map((s) => s.trim()).filter(Boolean).slice(0, 3);
  if (!tokens.length) {
    return sendSuccess(res, [], 'No products selected for comparison');
  }
  const isIds = tokens.every((t) => /^[a-f\d]{24}$/i.test(t));
  const query = isIds
    ? { _id: { $in: tokens }, status: 'published' }
    : { slug: { $in: tokens }, status: 'published' };

  const products = await Product.find(query)
    .populate('category', 'name slug')
    .populate('brand', 'name slug')
    .populate({ path: 'variants', match: { status: 'active' } })
    .lean();

  return sendSuccess(res, products, 'Comparison data retrieved');
});

const getPageBySlug = asyncHandler(async (req, res) => {
  const page = await WebsitePage.findOne({ slug: req.params.slug, status: 'published' }).lean();
  if (!page) return sendError(res, 'Page not found', 404);
  return sendSuccess(res, page, 'Page retrieved');
});

const getTestimonials = asyncHandler(async (req, res) => {
  const items = await Testimonial.find({ status: 'approved' }).sort({ displayOrder: 1, createdAt: -1 }).lean();
  return sendSuccess(res, items, 'Testimonials retrieved');
});

const getGallery = asyncHandler(async (req, res) => {
  const filter = { isActive: true };
  if (req.query.category && req.query.category !== 'all') {
    filter.category = req.query.category;
  }
  const items = await Gallery.find(filter).sort({ sortOrder: 1, createdAt: -1 }).lean();
  return sendSuccess(res, items, 'Gallery retrieved');
});

const getFaqs = asyncHandler(async (req, res) => {
  const filter = { isActive: true };
  if (req.query.category && req.query.category !== 'all') {
    filter.category = req.query.category;
  }
  const items = await FAQ.find(filter).sort({ sortOrder: 1, createdAt: -1 }).lean();
  return sendSuccess(res, items, 'FAQs retrieved');
});

const getFeatures = asyncHandler(async (req, res) => {
  const filter = { isActive: true };
  if (req.query.group) filter.group = req.query.group;
  const items = await Feature.find(filter).sort({ sortOrder: 1 }).lean();
  return sendSuccess(res, items, 'Features retrieved');
});

const getBlogs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = { status: 'published' };
  if (req.query.category) {
    const cat = await BlogCategory.findOne({ slug: req.query.category }).select('_id');
    if (cat) filter.category = cat._id;
  }
  const [blogs, total, categories] = await Promise.all([
    Blog.find(filter)
      .populate('category', 'name slug')
      .sort({ publishedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Blog.countDocuments(filter),
    BlogCategory.find({ isActive: true }).sort({ name: 1 }).lean()
  ]);
  return sendSuccess(res, { blogs, categories }, 'Blogs retrieved', 200, buildPaginationMeta(total, page, limit));
});

const getBlogBySlug = asyncHandler(async (req, res) => {
  const blog = await Blog.findOne({ slug: req.params.slug, status: 'published' })
    .populate('category', 'name slug')
    .lean();
  if (!blog) return sendError(res, 'Blog post not found', 404);
  const recent = await Blog.find({ status: 'published', _id: { $ne: blog._id } })
    .sort({ publishedAt: -1 })
    .limit(3)
    .lean();
  return sendSuccess(res, { blog, recent }, 'Blog post retrieved');
});

const getSitemapEntries = asyncHandler(async (req, res) => {
  const [products, categories, blogs, pages] = await Promise.all([
    Product.find({ status: 'published' }).select('slug updatedAt').lean(),
    Category.find({ isActive: true }).select('slug updatedAt').lean(),
    Blog.find({ status: 'published' }).select('slug updatedAt').lean(),
    WebsitePage.find({ status: 'published' }).select('slug updatedAt').lean()
  ]);
  return sendSuccess(res, { products, categories, blogs, pages }, 'Sitemap data retrieved');
});

module.exports = {
  getHomeData,
  getSettings,
  getBanners,
  getCategories,
  getBrands,
  getProducts,
  getProductBySlug,
  compareProducts,
  getPageBySlug,
  getTestimonials,
  getGallery,
  getFaqs,
  getFeatures,
  getBlogs,
  getBlogBySlug,
  getSitemapEntries
};
