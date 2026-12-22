const mongoose = require('mongoose');

const variantImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
    alt: { type: String, default: '' },
    sortOrder: { type: Number, default: 0 }
  },
  { _id: true }
);

const productVariantSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true, trim: true },
    sku: { type: String, required: true, unique: true, trim: true, uppercase: true },
    color: {
      name: { type: String, required: true, trim: true },
      hex: { type: String, default: '#0B2924', trim: true }
    },
    pricing: {
      regularPrice: { type: Number, default: null },
      offerPrice: { type: Number, default: null }
    },
    specifications: [
      {
        label: { type: String, required: true },
        value: { type: String, required: true },
        unit: { type: String, default: '' }
      }
    ],
    mainImage: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
      alt: { type: String, default: '' }
    },
    images: [variantImageSchema],
    availability: {
      type: String,
      enum: ['in_stock', 'pre_order', 'coming_soon', 'out_of_stock'],
      default: 'in_stock'
    },
    sortOrder: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active'
    }
  },
  { timestamps: true }
);

productVariantSchema.index({ product: 1, sortOrder: 1, status: 1 });

module.exports = mongoose.model('ProductVariant', productVariantSchema);
