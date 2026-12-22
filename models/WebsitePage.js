const mongoose = require('mongoose');

const pageSectionSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['hero', 'text', 'image_text', 'feature_grid', 'cta', 'stats', 'list'],
      default: 'text'
    },
    heading: { type: String, default: '' },
    subtitle: { type: String, default: '' },
    body: { type: String, default: '' },
    image: {
      url: { type: String, default: '' },
      alt: { type: String, default: '' }
    },
    ctaText: { type: String, default: '' },
    ctaUrl: { type: String, default: '' },
    items: [
      {
        title: { type: String, default: '' },
        description: { type: String, default: '' },
        icon: { type: String, default: '' },
        value: { type: String, default: '' }
      }
    ]
  },
  { _id: false }
);

const websitePageSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    eyebrow: { type: String, default: '' },
    subtitle: { type: String, default: '' },
    heroImage: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
      alt: { type: String, default: '' }
    },
    content: { type: String, default: '' },
    sections: [pageSectionSchema],
    status: { type: String, enum: ['draft', 'published'], default: 'published' },
    isSystemPage: { type: Boolean, default: false },
    seo: {
      title: { type: String, default: '' },
      description: { type: String, default: '' },
      keywords: [{ type: String, trim: true }],
      ogImage: { type: String, default: '' }
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('WebsitePage', websitePageSchema);
