/**
 * Puts the showroom's full address and Google Maps listing (client, 2 Jan 2027) in Website
 * Settings, and moves banner buttons from the old map link to the new one.
 * Saves the previous values in ../backups first. Safe to re-run.
 * Run: node seeds/showroom-address-2027-01-02.js [--dry-run]
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { Banner, WebsiteSetting } = require('../models');
const { SHOWROOM } = require('./data/tunwal-catalogue');

const DRY = process.argv.includes('--dry-run');
const OLD_LINK = /^https:\/\/www\.google\.com\/maps\/search\/Gopal/;

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  const s = await WebsiteSetting.findOne({ key: 'global' }).select('address googleMapsLink').lean();
  if (!s) throw new Error('No website settings found');
  const banners = await Banner.find({ $or: [{ buttonOneUrl: OLD_LINK }, { buttonTwoUrl: OLD_LINK }] }).select('internalName buttonOneUrl buttonTwoUrl').lean();
  console.log(`address: "${s.address}" -> "${SHOWROOM.address}"\nmap link: "${s.googleMapsLink}" -> "${SHOWROOM.mapsUrl}"\nbanners: ${banners.length}`);
  if (!DRY) {
    const dir = path.join(__dirname, '..', '..', 'backups');
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `before-showroom-address-${Date.now()}.json`);
    fs.writeFileSync(file, JSON.stringify({ settings: s, banners }, null, 2));
    await WebsiteSetting.updateOne({ _id: s._id }, { $set: { address: SHOWROOM.address, googleMapsLink: SHOWROOM.mapsUrl } });
    for (const key of ['buttonOneUrl', 'buttonTwoUrl']) await Banner.updateMany({ [key]: OLD_LINK }, { $set: { [key]: SHOWROOM.mapsUrl } });
    console.log(`Saved. Previous values: ${file}`);
  }
  await mongoose.disconnect();
})().catch(async (e) => {
  console.error(e);
  await mongoose.disconnect();
  process.exit(1);
});
