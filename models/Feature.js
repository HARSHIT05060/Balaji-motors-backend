const mongoose = require('mongoose');

const featureSchema = new mongoose.Schema(
  {
    group: {
      type: String,
      enum: ['technology', 'why_choose_us', 'service'],
      default: 'technology'
    },
    icon: { type: String, default: 'zap' },
    image: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
      alt: { type: String, default: '' }
    },
    eyebrow: { type: String, default: '' },
    heading: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    statValue: { type: String, default: '' },
    statLabel: { type: String, default: '' },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

featureSchema.index({ group: 1, isActive: 1, sortOrder: 1 });

module.exports = mongoose.model('Feature', featureSchema);
