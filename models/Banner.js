const mongoose = require('mongoose');

const bannerSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    internalName: { type: String, default: '', trim: true },
    placement: { type: String, enum: ['hero', 'promo'], default: 'hero' },
    desktopImage: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
      alt: { type: String, default: '' }
    },
    tabletImage: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
      alt: { type: String, default: '' }
    },
    mobileImage: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
      alt: { type: String, default: '' }
    },
    productImage: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
      alt: { type: String, default: '' }
    },
    eyebrow: { type: String, default: '' },
    heading: { type: String, required: true },
    subtitle: { type: String, default: '' },
    description: { type: String, default: '' },
    badges: [
      {
        label: { type: String, default: '' },
        value: { type: String, default: '' },
        icon: { type: String, default: 'zap' }
      }
    ],
    buttonOneText: { type: String, default: '' },
    buttonOneUrl: { type: String, default: '' },
    buttonTwoText: { type: String, default: '' },
    buttonTwoUrl: { type: String, default: '' },
    // Homepage hero only. studio: the site stages the featured models itself (rotating, with
    // spec chips) and the image is just the poster used in Admin and as a fallback.
    // photo: the desktop/mobile image fills the hero behind the text.
    heroStyle: { type: String, enum: ['studio', 'photo'], default: 'photo' },
    textAlignment: { type: String, enum: ['left', 'center', 'right'], default: 'left' },
    backgroundColor: { type: String, default: '#0B2924' },
    overlayOpacity: { type: Number, min: 0, max: 1, default: 0.35 },
    displayOrder: { type: Number, default: 0 },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    status: { type: String, enum: ['published', 'draft'], default: 'published' }
  },
  { timestamps: true }
);

bannerSchema.index({ placement: 1, status: 1, displayOrder: 1 });

module.exports = mongoose.model('Banner', bannerSchema);
