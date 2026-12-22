require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { Product, ProductVariant, Gallery } = require('../models');

async function run() {
  await connectDB();

  // 1. Update Obsidian Red variant on Demo Scooter Prime
  const vRes = await ProductVariant.updateMany(
    { $or: [{ name: /obsidian/i }, { 'color.name': /obsidian/i }] },
    {
      $set: {
        mainImage: { url: '/images/scooter-obsidian.png', alt: 'Obsidian Red' },
        images: [
          { url: '/images/scooter-obsidian.png', alt: 'Obsidian Red Studio View', sortOrder: 0 },
          { url: '/images/cockpit.jpg', alt: 'Obsidian Red Cockpit', sortOrder: 1 }
        ]
      }
    }
  );

  // 2. Also update Card 03 (demo-street-ev-bike) so all 3 "Built for Every You." cards are photorealistic Silver / Emerald / Obsidian!
  const pRes = await Product.updateOne(
    { slug: 'demo-street-ev-bike' },
    {
      $set: {
        images: [{ url: '/images/scooter-obsidian.png', alt: 'Obsidian Red Edition', type: 'main', sortOrder: 0 }]
      }
    }
  );

  // 3. Add to Showroom Gallery
  const exists = await Gallery.findOne({ 'image.url': '/images/scooter-obsidian.png' });
  if (!exists) {
    await Gallery.create({
      title: 'Obsidian Red Edition',
      caption: 'Matte obsidian charcoal finish with crimson accent trim.',
      category: 'vehicle_displays',
      image: { url: '/images/scooter-obsidian.png', alt: 'Obsidian Red Electric Scooter' },
      sortOrder: 4,
      isActive: true
    });
  }

  console.log({ variantsUpdated: vRes.modifiedCount, card03Updated: pRes.modifiedCount });
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
