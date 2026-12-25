/**
 * Puts the showroom's two mobile numbers (client, 25 Dec 2026) in Website Settings:
 * Contact Phone and Alternate Phone. WhatsApp is left as it is (not confirmed yet).
 * Safe to re-run.  Run: node seeds/showroom-phones-2026-12-25.js [--dry-run]
 */
require('dotenv').config();
const mongoose = require('mongoose');
const { WebsiteSetting } = require('../models');
const { SHOWROOM } = require('./data/tunwal-catalogue');

const DRY = process.argv.includes('--dry-run');

(async () => {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const s = await WebsiteSetting.findOne({ key: 'global' });
  if (!s) throw new Error('No website settings found');
  console.log(`contactPhone:   "${s.contactPhone || ''}" → "${SHOWROOM.phone}"`);
  console.log(`alternatePhone: "${s.alternatePhone || ''}" → "${SHOWROOM.alternatePhone}"`);
  if (!DRY) {
    await WebsiteSetting.updateOne({ _id: s._id }, { $set: { contactPhone: SHOWROOM.phone, alternatePhone: SHOWROOM.alternatePhone } });
  }
  await mongoose.disconnect();
  console.log(DRY ? 'Dry run — nothing written.' : 'Showroom phone numbers saved.');
})().catch(async (e) => {
  console.error(e);
  await mongoose.disconnect();
  process.exit(1);
});
