const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, AppError } = require('../utils/apiResponse');
const { Product, ProductVariant } = require('../models');
const { logActivity } = require('../utils/activityLogger');

const listVariants = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.params.id) filter.product = req.params.id;
  if (req.query.product) filter.product = req.query.product;
  if (req.query.status) filter.status = req.query.status;

  const variants = await ProductVariant.find(filter)
    .populate('product', 'name slug sku')
    .sort({ sortOrder: 1, createdAt: 1 });
  return sendSuccess(res, variants, 'Variants retrieved');
});

const createVariant = asyncHandler(async (req, res) => {
  const productId = req.params.id || req.body.product;
  const product = await Product.findById(productId);
  if (!product) throw new AppError('Parent product not found', 404);

  const data = { ...req.body, product: product._id };
  if (!data.sku) {
    const colorCode = (data.color?.name || 'VAR').replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6);
    data.sku = `${product.sku}-${colorCode}-${Date.now().toString().slice(-3)}`;
  } else {
    data.sku = String(data.sku).toUpperCase().trim();
  }

  if ((!data.mainImage || !data.mainImage.url) && Array.isArray(data.images) && data.images.length > 0) {
    data.mainImage = {
      url: data.images[0].url,
      publicId: data.images[0].publicId || '',
      alt: data.images[0].alt || `${product.name} - ${data.name}`
    };
  }

  const variant = await ProductVariant.create(data);
  await Product.findByIdAndUpdate(product._id, { $addToSet: { variants: variant._id } });

  await logActivity({
    req,
    action: 'CREATE',
    module: 'ProductVariants',
    targetId: variant._id,
    targetLabel: `${product.name} - ${variant.name}`
  });

  return sendSuccess(res, variant, 'Variant created successfully', 201);
});

const updateVariant = asyncHandler(async (req, res) => {
  const data = { ...req.body };
  if (data.sku) data.sku = String(data.sku).toUpperCase().trim();
  if ((!data.mainImage || !data.mainImage.url) && Array.isArray(data.images) && data.images.length > 0) {
    data.mainImage = {
      url: data.images[0].url,
      publicId: data.images[0].publicId || '',
      alt: data.images[0].alt || data.name || ''
    };
  }
  const variant = await ProductVariant.findByIdAndUpdate(req.params.id, data, {
    new: true,
    runValidators: true
  });
  if (!variant) throw new AppError('Variant not found', 404);

  await logActivity({
    req,
    action: 'UPDATE',
    module: 'ProductVariants',
    targetId: variant._id,
    targetLabel: variant.name
  });

  return sendSuccess(res, variant, 'Variant updated successfully');
});

const deleteVariant = asyncHandler(async (req, res) => {
  const variant = await ProductVariant.findByIdAndDelete(req.params.id);
  if (!variant) throw new AppError('Variant not found', 404);
  await Product.findByIdAndUpdate(variant.product, { $pull: { variants: variant._id } });

  await logActivity({
    req,
    action: 'DELETE',
    module: 'ProductVariants',
    targetId: variant._id,
    targetLabel: variant.name
  });

  return sendSuccess(res, { id: variant._id }, 'Variant deleted successfully');
});

module.exports = { listVariants, createVariant, updateVariant, deleteVariant };
