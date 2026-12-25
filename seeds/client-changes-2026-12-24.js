/**
 * Client changes of 22–24 Dec 2026, applied to an existing database. Safe to re-run.
 *
 *  - Commercial Vehicles removed: the category is switched off and the E-Boat archived
 *    (kept, not deleted, so it can come back from Admin).
 *  - Showroom: the client's Google Maps pin; "Official distributor of Tunwal E-Motors for
 *    South Gujarat"; placeholder phone / WhatsApp / email / hours cleared.
 *  - Colour options for Alfa Pro and Roma N (seeds/data/tunwal-catalogue.js → COLOURS).
 *  - Home page: "Photos & videos" section (video_section) instead of Technology &
 *    innovation; the client's showroom photo in Showroom experience and the gallery.
 *  - Menus: "Batteries & Accessories" → "Parts & Accessories".
 *
 * Run: node seeds/client-changes-2026-12-24.js [--dry-run]
 */
require('dotenv').config();
const mongoose = require('mongoose');
const { Category, Product, ProductVariant, Gallery, HomepageSection, NavigationMenu, WebsiteSetting, FAQ } = require('../models');
const { PLACEHOLDER_CONTACT_KEYS, isPlaceholderContact } = require('../utils/placeholderContact');
const { SHOWROOM, DISTRIBUTOR_LINE, COLOURS } = require('./data/tunwal-catalogue');

const DRY = process.argv.includes('--dry-run');
const log = (...a) => console.log(DRY ? '[dry-run]' : ' ✓', ...a);

const SHOWROOM_PHOTOS = [
  { url: '/assets/showroom/showroom-floor.webp', title: 'The showroom floor', alt: 'Tunwal electric scooters on the Balaji EV Motors showroom floor', width: 1280, height: 960 },
  { url: '/assets/showroom/showroom-lineup.webp', title: 'Tunwal line-up', alt: 'A line-up of Tunwal electric scooters in the showroom', width: 1280, height: 960 },
  { url: '/assets/showroom/showroom-lineup-wide.webp', title: 'In the showroom', alt: 'Tunwal electric scooters in the showroom', width: 1280, height: 960 }
];

async function run() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);

  // ---- commercial vehicles ---------------------------------------------
  const commercial = await Category.findOne({ slug: 'commercial-vehicles' });
  if (commercial) {
    if (!DRY) await Category.updateOne({ _id: commercial._id }, { isActive: false, showWhenEmpty: false });
    log('Commercial Vehicles category switched off');
    const inCat = await Product.find({ category: commercial._id, status: { $ne: 'archived' } }).select('name');
    if (!DRY) await Product.updateMany({ category: commercial._id }, { status: 'archived', featured: false, isPopular: false });
    log(`archived ${inCat.map((p) => p.name).join(', ') || 'no products'}`);
  }
  if (!DRY) await HomepageSection.updateMany({}, { $pull: { productIds: { $in: (await Product.find({ status: 'archived' }).select('_id')).map((p) => p._id) } } });

  // ---- settings --------------------------------------------------------
  const settings = await WebsiteSetting.findOne({ key: 'global' });
  if (settings) {
    const before = Object.fromEntries(PLACEHOLDER_CONTACT_KEYS.map((k) => [k, settings[k]]));
    settings.tagline = DISTRIBUTOR_LINE;
    settings.address = SHOWROOM.address;
    settings.city = SHOWROOM.city;
    settings.googleMapsLink = SHOWROOM.mapsUrl;
    for (const k of PLACEHOLDER_CONTACT_KEYS) if (isPlaceholderContact(k, settings[k])) settings[k] = '';
    settings.footer = {
      ...(settings.footer?.toObject?.() || settings.footer || {}),
      aboutText: 'Balaji EV Motors is the official distributor of Tunwal E-Motors Limited for South Gujarat — electric scooters and three-wheelers, with test rides, spare parts, batteries and after-sales service under one roof in Surat.'
    };
    settings.markModified('footer');
    settings.seo = {
      ...(settings.seo?.toObject?.() || settings.seo || {}),
      siteTitle: 'Balaji EV Motors | Official Tunwal E-Motors Distributor, South Gujarat',
      defaultDescription: 'Official distributor of Tunwal E-Motors Limited for South Gujarat, in Surat: Tunwal electric scooters and three-wheelers, spare parts, test rides and after-sales service.'
    };
    settings.markModified('seo');
    const cleared = PLACEHOLDER_CONTACT_KEYS.filter((k) => before[k] && !settings[k]);
    if (!DRY) await settings.save();
    log(`settings: address "${SHOWROOM.address}", Maps pin, tagline; cleared placeholders: ${cleared.join(', ') || 'none'}`);
  }

  // FAQ wording
  if (!DRY) {
    await FAQ.updateMany(
      { question: 'Is Balaji EV Motors an authorised Tunwal distributor?' },
      { answer: 'Yes. Balaji EV Motors is the official distributor of Tunwal E-Motors Limited for South Gujarat — we sell, register warranty for and service the Tunwal range.' }
    );
  }

  // ---- colours ---------------------------------------------------------
  for (const [slug, list] of Object.entries(COLOURS)) {
    const product = await Product.findOne({ slug });
    if (!product) { console.warn(`  ! ${slug} not found`); continue; }
    const ids = [];
    for (const [i, c] of list.entries()) {
      const sku = `TUN-${slug.toUpperCase()}-${c.name.toUpperCase().replace(/[^A-Z0-9]+/g, '-')}`;
      const doc = {
        product: product._id,
        name: `${product.name} ${c.name}`,
        sku,
        color: { name: c.name, hex: c.hex },
        mainImage: c.images[0] ? { url: c.images[0].url, alt: c.images[0].alt, publicId: '' } : { url: '', alt: '', publicId: '' },
        images: c.images.slice(1).map((im, k) => ({ url: im.url, alt: im.alt, publicId: '', sortOrder: k })),
        availability: 'in_stock',
        sortOrder: i,
        status: 'active'
      };
      if (DRY) { log(`${product.name}: ${c.name}`); continue; }
      const v = await ProductVariant.findOneAndUpdate({ sku }, doc, { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true });
      ids.push(v._id);
    }
    if (!DRY) {
      const notes = (product.pendingConfirmation || []).filter((n) => !/^Tunwal lists Tunwal Red, Midnight Black|^Colours: the website shows/.test(n));
      notes.push(`Colours: the website shows ${list.map((c) => c.name).join(' and ')} (the colours there are photos of). Confirm these are the colours you sell, and send photos of any other colours.`);
      await Product.updateOne({ _id: product._id }, { variants: ids, pendingConfirmation: notes });
      log(`${product.name}: ${list.map((c) => c.name).join(', ')}`);
    }
  }

  // ---- home page -------------------------------------------------------
  const video = {
    key: 'photos-videos',
    type: 'video_section',
    title: 'Photos & videos',
    eyebrow: 'Photos & videos',
    heading: 'See it. Then ride it.',
    subtitle: 'A look inside our showroom and out on the road with the Tunwal range — then come in and see every model in person.',
    theme: 'dark',
    isEnabled: true
  };
  const tech = await HomepageSection.findOne({ type: 'feature_cards' });
  if (!DRY) {
    await HomepageSection.findOneAndUpdate(
      { type: 'video_section' },
      { $set: video, $setOnInsert: { displayOrder: tech?.displayOrder ?? 6 } },
      { upsert: true, setDefaultsOnInsert: true }
    );
    // the Technology & innovation rail is no longer on the home page
    await HomepageSection.updateMany({ type: { $in: ['feature_cards', 'smart_ecosystem'] } }, { isEnabled: false });
    await HomepageSection.updateMany(
      { type: 'showroom_experience' },
      { image: { url: SHOWROOM_PHOTOS[0].url, alt: SHOWROOM_PHOTOS[0].alt, publicId: '' } }
    );
  }
  log('home: Photos & videos on, Technology & innovation off, showroom photo set');

  for (const [i, p] of SHOWROOM_PHOTOS.entries()) {
    if (DRY) continue;
    await Gallery.findOneAndUpdate(
      { 'image.url': p.url },
      { title: p.title, caption: '', category: 'showroom', image: { url: p.url, alt: p.alt, publicId: '', width: p.width, height: p.height }, sortOrder: -10 + i, isActive: true },
      { upsert: true, setDefaultsOnInsert: true }
    );
  }
  // E-Boat photos leave the gallery with the product
  if (!DRY) await Gallery.updateMany({ 'image.url': { $regex: '^/assets/products/e-boat/' } }, { isActive: false });
  log(`gallery: ${SHOWROOM_PHOTOS.length} showroom photos; E-Boat photos hidden`);

  // ---- menus -----------------------------------------------------------
  for (const menu of await NavigationMenu.find()) {
    let changed = false;
    const walk = (items = []) => items.forEach((it) => {
      if (it.url === '/batteries-accessories' && it.label !== 'Parts & Accessories') { it.label = 'Parts & Accessories'; changed = true; }
      if (/commercial-vehicles|\/e-boat$/.test(it.url || '')) { it.isEnabled = false; changed = true; }
      walk(it.children);
    });
    walk(menu.items);
    if (changed && !DRY) { menu.markModified('items'); await menu.save(); }
    if (changed) log(`menu "${menu.title}" updated`);
  }

  await mongoose.disconnect();
  console.log(DRY ? 'Dry run finished — nothing written.' : 'Client changes applied.');
}

run().catch(async (e) => {
  console.error(e);
  await mongoose.disconnect();
  process.exit(1);
});
