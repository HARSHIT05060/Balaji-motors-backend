const mongoose = require('mongoose');

const gallerySchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    caption: { type: String, default: '' },
    category: {
      type: String,
      enum: ['showroom', 'delivery', 'customer_visits', 'vehicle_displays', 'details', 'on_the_road', 'team', 'events'],
      default: 'showroom'
    },
    image: {
      url: { type: String, required: true },
      publicId: { type: String, default: '' },
      alt: { type: String, default: '' },
      // pixel size, used to lay out the masonry grid without jumps (optional)
      width: { type: Number, default: null },
      height: { type: Number, default: null }
    },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

gallerySchema.index({ category: 1, isActive: 1, sortOrder: 1 });

module.exports = mongoose.model('Gallery', gallerySchema);
