const mongoose = require('mongoose');

const testimonialSchema = new mongoose.Schema(
  {
    customerName: { type: String, required: true, trim: true },
    location: { type: String, default: '', trim: true },
    photo: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' }
    },
    review: { type: String, required: true },
    rating: { type: Number, min: 1, max: 5, default: 5 },
    vehicleModel: { type: String, default: '' },
    reviewDate: { type: Date, default: Date.now },
    isDemoData: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['pending', 'approved', 'hidden'],
      default: 'approved'
    },
    displayOrder: { type: Number, default: 0 }
  },
  { timestamps: true }
);

testimonialSchema.index({ status: 1, displayOrder: 1 });

module.exports = mongoose.model('Testimonial', testimonialSchema);
