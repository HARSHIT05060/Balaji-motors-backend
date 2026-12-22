// Regenerates the automatic SEO of every product (utils/productSeo.js).
//   node seeds/refresh-product-seo.js
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { Product } = require('../models');
const { buildProductSeo } = require('../utils/productSeo');

(async () => {
  await connectDB();
  const products = await Product.find().populate('category', 'name slug').populate('brand', 'name').lean();
  for (const p of products) {
    if (p.seo && p.seo.auto === false) continue; // edited by hand in Admin — keep it
    const seo = await buildProductSeo(p);
    await Product.updateOne({ _id: p._id }, { $set: { seo } });
    if (p.status === 'published') console.log(`  ${p.name.padEnd(18)} ${seo.title}\n  ${' '.repeat(18)} ${seo.description}`);
  }
  console.log(`SEO refreshed for ${products.length} products.`);
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
