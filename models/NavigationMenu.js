const mongoose = require('mongoose');

const subItemSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
    isExternal: { type: Boolean, default: false },
    isEnabled: { type: Boolean, default: true },
    order: { type: Number, default: 0 }
  },
  { _id: true }
);

const menuItemSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
    isExternal: { type: Boolean, default: false },
    isEnabled: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
    children: [subItemSchema]
  },
  { _id: true }
);

const navigationMenuSchema = new mongoose.Schema(
  {
    location: {
      type: String,
      required: true,
      unique: true,
      enum: ['header', 'footer_quick', 'footer_legal']
    },
    title: { type: String, required: true },
    items: [menuItemSchema]
  },
  { timestamps: true }
);

module.exports = mongoose.model('NavigationMenu', navigationMenuSchema);
