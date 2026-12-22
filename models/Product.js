const mongoose = require('mongoose');

const specItemSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    value: { type: String, required: true, trim: true },
    unit: { type: String, default: '', trim: true },
    group: { type: String, default: 'General', trim: true }
  },
  { _id: false }
);

// A purchasable build of a model (tyre size / battery chemistry / capacity), as the
// manufacturer lists it. Colours are kept separately (ProductVariant).
const configurationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    batteryType: { type: String, default: '', trim: true },
    batteryCapacity: { type: String, default: '', trim: true },
    rangeKm: { type: String, default: '', trim: true },
    topSpeedKmph: { type: Number, default: null },
    chargingTime: { type: String, default: '', trim: true },
    exShowroomPrice: { type: Number, default: null },
    sortOrder: { type: Number, default: 0 }
  },
  { _id: true }
);

const imageItemSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
    alt: { type: String, default: '' },
    type: {
      type: String,
      enum: ['main', 'front', 'side', 'rear', 'left', 'right', 'detail', 'lifestyle', 'gallery'],
      default: 'gallery'
    },
    sortOrder: { type: Number, default: 0 }
  },
  { _id: true }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    sku: { type: String, required: true, unique: true, trim: true, uppercase: true },
    brand: { type: mongoose.Schema.Types.ObjectId, ref: 'Brand', default: null },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    productType: {
      type: String,
      enum: ['vehicle', 'battery', 'accessory', 'service', 'other'],
      default: 'vehicle'
    },
    shortDescription: { type: String, default: '' },
    description: { type: String, default: '' },
    highlights: [{ type: String, trim: true }],
    pricing: {
      regularPrice: { type: Number, default: null },
      offerPrice: { type: Number, default: null },
      startingPrice: { type: Number, default: null },
      priceLabel: { type: String, default: 'Starting Ex-Showroom' },
      exShowroomPrice: { type: Number, default: null },
      onRoadPrice: { type: Number, default: null },
      emiAmount: { type: Number, default: null },
      emiDisclaimer: {
        type: String,
        default: 'Indicative EMI only. Actual finance terms depend on the finance provider and eligibility.'
      }
    },
    keySpecs: {
      maxSpeed: { type: Number, default: null },
      rangeKm: { type: Number, default: null },
      rangeLabel: { type: String, default: '' },
      motorPower: { type: String, default: '' },
      batteryCapacity: { type: String, default: '' },
      batteryType: { type: String, default: '' },
      chargingTime: { type: String, default: '' },
      brakeType: { type: String, default: '' },
      tyreType: { type: String, default: '' },
      weight: { type: String, default: '' },
      loadCapacity: { type: String, default: '' },
      warranty: { type: String, default: '' },
      motorType: { type: String, default: '' },
      operatingVoltage: { type: String, default: '' },
      licenceRequired: { type: String, default: '' }
    },
    segment: { type: String, default: '', trim: true },
    configurations: [configurationSchema],
    specifications: [specItemSchema],
    batteryChargingInfo: { type: String, default: '' },
    warrantyInfo: { type: String, default: '' },
    images: [imageItemSchema],
    variants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'ProductVariant' }],
    videos: [
      {
        title: { type: String, default: '' },
        url: { type: String, required: true },
        thumbnail: { type: String, default: '' },
        source: { type: String, enum: ['upload', 'youtube'], default: 'youtube' }
      }
    ],
    brochure: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
      filename: { type: String, default: '' }
    },
    faqs: [
      {
        question: { type: String, required: true },
        answer: { type: String, required: true }
      }
    ],
    // Where the published data came from, and what still needs the business to confirm.
    dataSource: {
      manufacturer: { type: String, default: '' },
      url: { type: String, default: '' },
      verifiedOn: { type: Date, default: null },
      notes: { type: String, default: '' }
    },
    pendingConfirmation: [{ type: String, trim: true }],
    featured: { type: Boolean, default: false },
    isNewArrival: { type: Boolean, default: false },
    isPopular: { type: Boolean, default: false },
    isDemoData: { type: Boolean, default: false },
    availability: {
      type: String,
      enum: ['in_stock', 'pre_order', 'coming_soon', 'out_of_stock', 'on_request'],
      default: 'on_request'
    },
    status: {
      type: String,
      enum: ['draft', 'published', 'archived'],
      default: 'draft'
    },
    sortOrder: { type: Number, default: 0 },
    seo: {
      title: { type: String, default: '' },
      description: { type: String, default: '' },
      keywords: [{ type: String, trim: true }],
      canonicalUrl: { type: String, default: '' },
      ogImage: { type: String, default: '' },
      // set by utils/productSeo on every save — the fields above are generated, not typed
      auto: { type: Boolean, default: true }
    }
  },
  { timestamps: true }
);

productSchema.index({ category: 1, status: 1 });
productSchema.index({ status: 1, featured: 1, sortOrder: 1 });
productSchema.index({ 'pricing.startingPrice': 1 });
productSchema.index({ 'keySpecs.rangeKm': 1 });
productSchema.index({ 'keySpecs.maxSpeed': 1 });
productSchema.index({ name: 'text', shortDescription: 'text', sku: 'text' });

module.exports = mongoose.model('Product', productSchema);
