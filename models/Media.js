const mongoose = require('mongoose');

const mediaSchema = new mongoose.Schema(
  {
    filename: { type: String, required: true },
    originalName: { type: String, default: '' },
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
    mimeType: { type: String, default: '' },
    mediaType: {
      type: String,
      enum: ['image', 'video', 'pdf', 'other'],
      default: 'image'
    },
    folder: { type: String, default: 'general' },
    alt: { type: String, default: '' },
    width: { type: Number, default: null },
    height: { type: Number, default: null },
    size: { type: Number, default: 0 },
    provider: { type: String, enum: ['cloudinary', 'local', 'external'], default: 'local' },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'AdminUser', default: null }
  },
  { timestamps: true }
);

mediaSchema.index({ mediaType: 1, createdAt: -1 });
mediaSchema.index({ originalName: 'text', alt: 'text', filename: 'text' });

module.exports = mongoose.model('Media', mediaSchema);
