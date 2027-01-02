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
    // shown first; within the pinned photos, and within the rest, sortOrder decides
    isPinned: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

gallerySchema.index({ category: 1, isActive: 1, sortOrder: 1 });

// The most photos the gallery may hold, hidden ones included. To add more, delete some first.
const MAX_PHOTOS = 100;

// The order visitors and Admin see. Sorted here rather than in the query because photos
// saved before pinning existed have no isPinned value.
const inOrder = (items) =>
  [...items].sort((a, b) =>
    Number(!!b.isPinned) - Number(!!a.isPinned) || (a.sortOrder || 0) - (b.sortOrder || 0) || new Date(b.createdAt) - new Date(a.createdAt));

module.exports = mongoose.model('Gallery', gallerySchema);
module.exports.MAX_PHOTOS = MAX_PHOTOS;
module.exports.inOrder = inOrder;
