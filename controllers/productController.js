const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, AppError } = require('../utils/apiResponse');
const { Product, ProductVariant } = require('../models');
const { parsePagination, buildPaginationMeta, escapeRegex } = require('../utils/queryBuilder');
const { slugify } = require('../utils/slugify');
const { logActivity } = require('../utils/activityLogger');
const { buildProductSeo, lowestPrice } = require('../utils/productSeo');

// Prices and SEO are derived, not typed: the "from" price is the lowest build price when
// none is given, and SEO is rebuilt from the product's data on every save.
const fillStartingPrice = (data) => {
  if (!data.pricing) data.pricing = {};
  const empty = (v) => v === undefined || v === null || v === '';
  if (empty(data.pricing.startingPrice)) data.pricing.startingPrice = lowestPrice({ ...data, pricing: { ...data.pricing, startingPrice: null } });
};
const refreshSeo = async (product) => {
  const seo = await buildProductSeo(product.toObject ? product.toObject() : product);
  await Product.updateOne({ _id: product._id }, { $set: { seo } });
  if (product.set) product.set('seo', seo);
  return product;
};

const listProducts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = {};
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ name: rx }, { sku: rx }, { slug: rx }, { shortDescription: rx }];
  }
  if (req.query.status) filter.status = req.query.status;
  if (req.query.category) filter.category = req.query.category;
  if (req.query.brand) filter.brand = req.query.brand;
  if (req.query.productType) filter.productType = req.query.productType;
  if (req.query.featured === 'true') filter.featured = true;

  let sort = { sortOrder: 1, createdAt: -1 };
  if (req.query.sort === 'latest') sort = { createdAt: -1 };
  if (req.query.sort === 'price_asc') sort = { 'pricing.startingPrice': 1 };
  if (req.query.sort === 'price_desc') sort = { 'pricing.startingPrice': -1 };
  if (req.query.sort === 'name') sort = { name: 1 };

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug')
      .populate('brand', 'name slug')
      .populate('variants')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Product.countDocuments(filter)
  ]);

  return sendSuccess(res, products, 'Products retrieved', 200, buildPaginationMeta(total, page, limit));
});

const getProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id)
    .populate('category', 'name slug')
    .populate('brand', 'name slug')
    .populate({ path: 'variants', options: { sort: { sortOrder: 1, createdAt: 1 } } });
  if (!product) throw new AppError('Product not found', 404);
  return sendSuccess(res, product, 'Product retrieved');
});

const createProduct = asyncHandler(async (req, res) => {
  const data = { ...req.body };
  data.slug = slugify(data.slug || data.name);
  data.sku = String(data.sku || `${data.slug.toUpperCase().slice(0, 12)}-${Date.now().toString().slice(-4)}`).toUpperCase();
  delete data.seo;
  fillStartingPrice(data);
  const product = await Product.create(data);
  await refreshSeo(product);
  await logActivity({
    req,
    action: 'CREATE',
    module: 'Products',
    targetId: product._id,
    targetLabel: product.name
  });
  return sendSuccess(res, product, 'Product created successfully', 201);
});

const updateProduct = asyncHandler(async (req, res) => {
  const data = { ...req.body };
  if (data.slug) data.slug = slugify(data.slug);
  if (data.sku) data.sku = String(data.sku).toUpperCase().trim();
  delete data.seo;
  if (data.pricing || data.configurations) fillStartingPrice(data);
  const product = await Product.findByIdAndUpdate(req.params.id, data, {
    new: true,
    runValidators: true
  })
    .populate('category', 'name slug')
    .populate('brand', 'name slug')
    .populate({ path: 'variants', options: { sort: { sortOrder: 1 } } });

  if (!product) throw new AppError('Product not found', 404);
  await refreshSeo(product);
  await logActivity({
    req,
    action: 'UPDATE',
    module: 'Products',
    targetId: product._id,
    targetLabel: product.name
  });
  return sendSuccess(res, product, 'Product updated successfully');
});

const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw new AppError('Product not found', 404);
  await ProductVariant.deleteMany({ product: product._id });
  await logActivity({
    req,
    action: 'DELETE',
    module: 'Products',
    targetId: product._id,
    targetLabel: product.name
  });
  return sendSuccess(res, { id: product._id }, 'Product and its variants deleted');
});

const bulkStatus = asyncHandler(async (req, res) => {
  const { ids = [], status } = req.body;
  if (!Array.isArray(ids) || !ids.length || !['draft', 'published', 'archived'].includes(status)) {
    throw new AppError('Valid product IDs and status are required', 400);
  }
  const result = await Product.updateMany({ _id: { $in: ids } }, { $set: { status } });
  await logActivity({
    req,
    action: 'BULK_STATUS',
    module: 'Products',
    details: `Updated ${result.modifiedCount} products to ${status}`
  });
  return sendSuccess(res, { modifiedCount: result.modifiedCount }, `Updated ${result.modifiedCount} products`);
});

module.exports = {
  listProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  bulkStatus
};
