const mongoose = require('mongoose');

const homepageSectionSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    type: {
      type: String,
      required: true,
      enum: [
        'hero_banner',
        'category_grid',
        'featured_products',
        'brand_story',
        'feature_cards',
        'product_showcase',
        'why_choose_us',
        'promo_banner',
        'testimonials',
        'gallery',
        'faq',
        'contact_cta',
        'statistics',
        'video_section',
        'image_text',
        'smart_ecosystem',
        'showroom_experience'
      ]
    },
    eyebrow: { type: String, default: '' },
    heading: { type: String, default: '' },
    subtitle: { type: String, default: '' },
    description: { type: String, default: '' },
    image: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
      alt: { type: String, default: '' }
    },
    backgroundImage: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' }
    },
    backgroundColor: { type: String, default: '' },
    theme: { type: String, enum: ['dark', 'light', 'emerald'], default: 'light' },
    textAlignment: { type: String, enum: ['left', 'center', 'right'], default: 'left' },
    layout: { type: String, default: 'default' },
    ctaText: { type: String, default: '' },
    ctaUrl: { type: String, default: '' },
    secondaryCtaText: { type: String, default: '' },
    secondaryCtaUrl: { type: String, default: '' },
    productIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
    productLimit: { type: Number, default: 6 },
    config: { type: mongoose.Schema.Types.Mixed, default: {} },
    displayOrder: { type: Number, default: 0 },
    isEnabled: { type: Boolean, default: true },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null }
  },
  { timestamps: true }
);

homepageSectionSchema.index({ isEnabled: 1, displayOrder: 1 });

module.exports = mongoose.model('HomepageSection', homepageSectionSchema);
