const mongoose = require('mongoose');

const noteSchema = new mongoose.Schema(
  {
    text: { type: String, required: true },
    addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'AdminUser', default: null },
    addedByName: { type: String, default: 'Admin' },
    createdAt: { type: Date, default: Date.now }
  },
  { _id: true }
);

const historySchema = new mongoose.Schema(
  {
    action: { type: String, required: true },
    byName: { type: String, default: 'System' },
    createdAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const enquirySchema = new mongoose.Schema(
  {
    enquiryId: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, default: '', trim: true, lowercase: true },
    city: { type: String, default: '', trim: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
    productName: { type: String, default: '' },
    variant: { type: mongoose.Schema.Types.ObjectId, ref: 'ProductVariant', default: null },
    variantName: { type: String, default: '' },
    source: {
      type: String,
      enum: ['website_enquiry', 'contact_form', 'product_page', 'whatsapp', 'comparison', 'service'],
      default: 'website_enquiry'
    },
    subject: { type: String, default: '' },
    message: { type: String, default: '' },
    status: {
      type: String,
      enum: ['new', 'in_progress', 'contacted', 'interested', 'converted', 'not_interested', 'closed'],
      default: 'new'
    },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'AdminUser', default: null },
    followUpDate: { type: Date, default: null },
    notes: [noteSchema],
    history: [historySchema]
  },
  { timestamps: true }
);

enquirySchema.index({ phone: 1 });
enquirySchema.index({ status: 1, createdAt: -1 });
enquirySchema.index({ source: 1 });

module.exports = mongoose.model('Enquiry', enquirySchema);
