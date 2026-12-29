/**
 * Homepage banners and wording without commercial vehicles (client, 29 Dec 2026).
 *
 *  - Sets up the three hero banners in seeds/data/hero-banners.js; "Hero 1" goes live.
 *    Re-running resets those three to their original text and images.
 *  - Removes the leftover "utility EV" wording from the range section and the About page.
 *
 * Run: node seeds/hero-banners-2026-12-29.js [--dry-run]
 */
require('dotenv').config();
const mongoose = require('mongoose');
const { Banner, HomepageSection, WebsitePage } = require('../models');
const { HEROES } = require('./data/hero-banners');

const DRY = process.argv.includes('--dry-run');

const WORDING = [
  [HomepageSection, 'subtitle', 'three-wheelers for independent mobility and utility EVs for work', 'three-wheelers for independent mobility'],
  [WebsitePage, 'content', 'electric scooter, looking at a three-wheeler for independent mobility, or need a utility EV for work, our', 'electric scooter or looking at a three-wheeler for independent mobility, our']
];

(async () => {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  for (const h of HEROES) {
    if (!DRY) await Banner.findOneAndUpdate({ internalName: h.internalName }, h, { upsert: true, setDefaultsOnInsert: true, runValidators: true });
    console.log(`banner: ${h.title} (${h.status})`);
  }
  // any other hero banner is kept, as a draft, after these
  if (!DRY) await Banner.updateMany({ placement: 'hero', internalName: { $nin: HEROES.map((h) => h.internalName) } }, { status: 'draft', displayOrder: HEROES.length });
  for (const [Model, field, from, to] of WORDING) {
    for (const doc of await Model.find({ [field]: { $regex: from } })) {
      if (!DRY) await Model.updateOne({ _id: doc._id }, { $set: { [field]: doc[field].replace(from, to) } });
      console.log(`${Model.modelName} "${doc.title}": wording updated`);
    }
  }
  await mongoose.disconnect();
  console.log(DRY ? 'Dry run — nothing written.' : 'Done.');
})().catch(async (e) => {
  console.error(e);
  await mongoose.disconnect();
  process.exit(1);
});
