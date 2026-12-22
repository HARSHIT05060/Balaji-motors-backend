const mongoose = require('mongoose');

const testRideBookingSchema = new mongoose.Schema(
  {
    bookingId: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, default: '', trim: true, lowercase: true },
    city: { type: String, default: '', trim: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
    productName: { type: String, default: '' },
    variant: { type: mongoose.Schema.Types.ObjectId, ref: 'ProductVariant', default: null },
    variantName: { type: String, default: '' },
    preferredDate: { type: Date, required: true },
    preferredTime: { type: String, required: true },
    message: { type: String, default: '' },
    status: {
      type: String,
      enum: ['new', 'contacted', 'scheduled', 'completed', 'cancelled'],
      default: 'new'
    },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'AdminUser', default: null },
    internalNotes: { type: String, default: '' }
  },
  { timestamps: true }
);

testRideBookingSchema.index({ preferredDate: 1 });
testRideBookingSchema.index({ status: 1, createdAt: -1 });
testRideBookingSchema.index({ phone: 1 });

module.exports = mongoose.model('TestRideBooking', testRideBookingSchema);
