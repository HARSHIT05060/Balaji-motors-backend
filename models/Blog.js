const mongoose = require('mongoose');

const blogSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'BlogCategory', default: null },
    excerpt: { type: String, default: '' },
    content: { type: String, required: true },
    featuredImage: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
      alt: { type: String, default: '' }
    },
    authorName: { type: String, default: 'Balaji EV Editorial' },
    readTime: { type: String, default: '4 min read' },
    tags: [{ type: String, trim: true }],
    publishedAt: { type: Date, default: null },
    status: { type: String, enum: ['draft', 'published'], default: 'draft' },
    seo: {
      title: { type: String, default: '' },
      description: { type: String, default: '' },
      keywords: [{ type: String, trim: true }]
    }
  },
  { timestamps: true }
);

blogSchema.index({ status: 1, publishedAt: -1 });

module.exports = mongoose.model('Blog', blogSchema);
