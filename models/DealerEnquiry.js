const mongoose = require('mongoose');

// Dealership / partnership applications from /become-a-dealer.
const STATUSES = ['new', 'contacted', 'under_discussion', 'approved', 'rejected', 'closed'];
const CATEGORIES = ['electric_scooters', 'three_wheelers', 'commercial_vehicles', 'multiple'];
const SHOWROOM = ['yes', 'no', 'planning'];

const noteSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, maxlength: 2000 },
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

const str = (max) => ({ type: String, default: '', trim: true, maxlength: max });

const dealerEnquirySchema = new mongoose.Schema(
  {
    enquiryId: { type: String, required: true, unique: true },

    // applicant
    name: { type: String, required: true, trim: true, maxlength: 120 },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    whatsapp: str(20),
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 160 },

    // business — no longer asked on the website (client, 30 Dec 2026); kept for earlier applications
    businessName: str(160),
    businessType: str(80),
    experience: str(80),
    businessCategory: str(120),

    // location
    state: { type: String, required: true, trim: true, maxlength: 60 },
    city: { type: String, required: true, trim: true, maxlength: 80 },
    area: str(120),
    address: str(400),
    pincode: str(6),

    // requirements — no longer asked either
    categories: { type: [{ type: String, enum: CATEGORIES }], default: [] },
    showroom: { type: String, enum: SHOWROOM },
    spaceAvailable: str(120),
    investmentRange: str(60),
    preferredLocation: str(160),
    message: str(2000),

    consent: { type: Boolean, required: true },
    consentAt: { type: Date, default: null },

    status: { type: String, enum: STATUSES, default: 'new' },
    notes: [noteSchema],
    history: [historySchema]
  },
  { timestamps: true }
);

dealerEnquirySchema.index({ status: 1, createdAt: -1 });
dealerEnquirySchema.index({ phone: 1 });
dealerEnquirySchema.index({ city: 1 });

const DealerEnquiry = mongoose.model('DealerEnquiry', dealerEnquirySchema);
module.exports = DealerEnquiry;
module.exports.STATUSES = STATUSES;
module.exports.CATEGORIES = CATEGORIES;
module.exports.SHOWROOM = SHOWROOM;
