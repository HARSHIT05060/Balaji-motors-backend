/**
 * Replaces the demo catalogue with the Tunwal E-Motors range sold by
 * Balaji EV Motors (official distributor of Tunwal E-Motors Limited for South Gujarat). Safe to re-run:
 * upserts by slug/SKU.
 *
 * Run part of it with --only=products,features,faqs,settings,home (home = homepage
 * sections, banners, gallery, links and page images; it needs products in the same run).
 *
 *  - Products, categories and brand from seeds/data/tunwal-catalogue.js
 *  - Images from seeds/data/tunwal-images.json (self-hosted under /assets)
 *  - Demo products/brands/testimonials archived, not deleted
 *  - Homepage media, gallery, technology features and links moved to the real range
 *
 * Run: node seeds/tunwal-catalogue.js [--only=products,faqs]
 */
require('dotenv').config();
const mongoose = require('mongoose');
const {
  Brand, Category, Product, ProductVariant, Banner, Gallery, Feature, Testimonial,
  HomepageSection, NavigationMenu, WebsiteSetting, FAQ
} = require('../models');
const { PLACEHOLDER_CONTACT_KEYS, isPlaceholderContact } = require('../utils/placeholderContact');
const { VERIFIED_ON, SITE, COMMON, LISTED_COLOURS, MODELS, CATEGORIES, SOLD_BATTERY_TYPES, SHOWROOM, DISTRIBUTOR_LINE } = require('./data/tunwal-catalogue');
const { pricesShown, loadPricesShown } = require('../middleware/hidePrices');

const ONLY = ((process.argv.find((a) => a.startsWith('--only=')) || '').slice(7)).split(',').filter(Boolean);
const want = (part) => !ONLY.length || ONLY.includes(part);
// Only the builds the showroom sells (see SOLD_BATTERY_TYPES)
const soldBuilds = (m) => m.configurations.filter((c) => SOLD_BATTERY_TYPES.includes(c.batteryType));
const IMAGES = require('./data/tunwal-images.json');
const { buildProductSeo } = require('../utils/productSeo');

const inr = (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
const spread = (vals) => {
  const nums = vals.flatMap((v) => String(v).split(/[–-]/).map(Number)).filter((n) => !Number.isNaN(n));
  const lo = Math.min(...nums); const hi = Math.max(...nums);
  return { lo, hi, label: lo === hi ? `${hi}` : `${lo}–${hi}` };
};
const uniq = (a) => [...new Set(a.filter(Boolean))];

function imageType(entry) {
  if (entry.kind === 'studio') return 'main';
  if (entry.kind === 'detail') return 'detail';
  const n = entry.url.split('/').pop();
  if (/-front\.webp$/.test(n)) return 'front';
  if (/-rear\.webp$/.test(n)) return 'rear';
  if (/-side/.test(n)) return 'side';
  return 'gallery';
}

function buildFaqs(m, cfg = soldBuilds(m)) {
  const range = spread(cfg.map((c) => c.rangeKm));
  const charge = uniq(cfg.map((c) => `${c.chargingTime} (${c.batteryType.toLowerCase()})`)).join(', ');
  const prices = cfg.map((c) => c.exShowroomPrice);
  return [
    {
      question: `Do I need a driving licence or registration for the ${m.name}?`,
      answer: `No. The ${m.name} is a low-speed electric vehicle with a top speed of ${COMMON.topSpeedKmph} km/h, so it needs no driving licence and no vehicle registration.`
    },
    {
      question: `What range does the ${m.name} give on a charge?`,
      answer: `Tunwal claims ${range.label} km per full charge${cfg.length > 1 ? ', depending on the build' : ''}. Real-world range varies with load, road, speed and how the battery has been cared for.`
    },
    {
      question: 'How long does charging take, and can I charge at home?',
      answer: `Yes — it charges from a standard household socket. A full charge takes about ${charge}.`
    },
    {
      question: 'What warranty do I get?',
      answer: `Tunwal gives a ${COMMON.warranty.replace(' manufacturer', '')} on the ${m.name}. Balaji EV Motors handles warranty claims and servicing at our workshop — ask us for the full terms at purchase.`
    },
    pricesShown()
      ? {
          question: 'What is the on-road price?',
          answer: `The ${m.name} is listed from ${inr(Math.min(...prices))} ex-showroom. Your on-road price depends on the build, accessories, insurance and any offers — call or WhatsApp us for an exact quote.`
        }
      : {
          question: `How much does the ${m.name} cost?`,
          answer: `Call, WhatsApp or visit us for the current price of the ${m.name}. The on-road price depends on the build, accessories, insurance and any offers, so we give you an exact quote.`
        }
  ];
}

async function run() {
  await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);
  await loadPricesShown(); // FAQ and SEO text follow the Admin "Prices on website" switch
  const verifiedOn = new Date(VERIFIED_ON);

  const bySlug = {};
  if (want('products')) {
  // ---- brand -------------------------------------------------------------
  const brand = await Brand.findOneAndUpdate(
    { slug: 'tunwal-e-motors' },
    {
      name: 'Tunwal E-Motors',
      slug: 'tunwal-e-motors',
      description: 'Indian electric two- and three-wheeler manufacturer. Balaji EV Motors is the official distributor of Tunwal E-Motors Limited for South Gujarat.',
      websiteUrl: SITE,
      isActive: true
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  await Brand.updateMany({ slug: { $ne: 'tunwal-e-motors' } }, { isActive: false });

  // ---- categories --------------------------------------------------------
  const cats = {};
  for (const c of CATEGORIES) {
    cats[c.slug] = await Category.findOneAndUpdate(
      { slug: c.slug },
      {
        name: c.name, slug: c.slug, description: c.description, displayOrder: c.displayOrder, isActive: true, showWhenEmpty: false,
        image: { url: c.image, alt: `Tunwal ${c.name}`, publicId: '' },
        seo: { title: `Tunwal ${c.name} | Balaji EV Motors`, description: c.description }
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }
  await Category.updateMany({ slug: { $nin: CATEGORIES.map((c) => c.slug) } }, { isActive: false, showWhenEmpty: false });

  // ---- products ----------------------------------------------------------
  for (const m of MODELS) {
    const cfg = soldBuilds(m).map((c, i) => ({ ...c, topSpeedKmph: COMMON.topSpeedKmph, sortOrder: i }));
    const range = spread(cfg.map((c) => c.rangeKm));
    const priceFrom = Math.min(...cfg.map((c) => c.exShowroomPrice));
    const chemistries = uniq(cfg.map((c) => c.batteryType));
    const charging = uniq(cfg.map((c) => c.chargingTime));
    const batteryOptions = chemistries.join(' or ');
    const batteryCapacity = uniq(cfg.map((c) => (chemistries.length > 1 ? `${c.batteryCapacity} ${c.batteryType.toLowerCase()}` : c.batteryCapacity))).join(' · ');
    const imgs = (IMAGES.products[m.slug] || []).map((e, i) => ({ url: e.url, alt: e.alt, type: imageType(e), sortOrder: i, publicId: '' }));

    const doc = {
      name: m.name,
      slug: m.slug,
      sku: `TUN-${m.slug.toUpperCase()}`,
      brand: brand._id,
      category: cats[m.category]._id,
      productType: 'vehicle',
      shortDescription: m.tagline,
      description: m.description,
      highlights: uniq([...m.features, 'No driving licence or registration needed']),
      segment: m.segment,
      pricing: {
        startingPrice: priceFrom,
        exShowroomPrice: priceFrom,
        regularPrice: null,
        offerPrice: null,
        onRoadPrice: null,
        emiAmount: null,
        priceLabel: cfg.length > 1 ? 'Ex-showroom, from' : 'Ex-showroom'
      },
      keySpecs: {
        maxSpeed: COMMON.topSpeedKmph,
        rangeKm: range.hi,
        rangeLabel: `${range.label} km`,
        motorPower: '',
        motorType: COMMON.motorType,
        operatingVoltage: m.operatingVoltage,
        batteryType: chemistries.join(' / '),
        batteryCapacity,
        chargingTime: charging.join(' / ').replace(/ h \/ /g, ' / '),
        brakeType: m.brakes,
        tyreType: m.tyres,
        weight: '',
        loadCapacity: m.loadCapacity,
        warranty: COMMON.warranty,
        licenceRequired: COMMON.licence
      },
      configurations: cfg,
      specifications: [
        { label: 'Segment', value: m.segment, group: 'General' },
        { label: 'Reverse gear', value: m.reverseGear ? 'Yes' : 'No', group: 'General' },
        { label: 'Battery options', value: batteryOptions, group: 'Battery & charging' }
      ],
      batteryChargingInfo: `${m.name} runs a ${m.operatingVoltage} system with ${batteryOptions.toLowerCase()} batteries (${batteryCapacity}). It charges from a standard household socket${chemistries.length > 1 ? ` — ${cfg.map((c) => `${c.batteryType.toLowerCase()} in about ${c.chargingTime.replace(/ h$/, ' hours')}`).filter((v, i, all) => all.indexOf(v) === i).join(', ')}` : ` in about ${charging.join(' / ').replace(/ h$/, ' hours')}`}.`,
      warrantyInfo: `${COMMON.warranty[0].toUpperCase()}${COMMON.warranty.slice(1)} from Tunwal E-Motors. Claims, servicing and genuine parts through Balaji EV Motors.`,
      images: imgs,
      videos: m.videos.map((v) => ({ ...v, source: 'youtube', thumbnail: '' })),
      brochure: { url: '', publicId: '', filename: '' },
      faqs: buildFaqs(m, cfg),
      featured: m.featured,
      isNewArrival: false,
      isPopular: m.featured,
      isDemoData: false,
      availability: 'on_request',
      status: 'published',
      sortOrder: m.sortOrder,
      dataSource: {
        manufacturer: 'Tunwal E-Motors Ltd',
        url: `${SITE}/products/${m.slug}`,
        verifiedOn,
        notes: 'Specifications and ex-showroom prices as published by the manufacturer. Range figures are manufacturer claims.'
      },
      pendingConfirmation: [...m.pendingConfirmation, LISTED_COLOURS]
    };
    bySlug[m.slug] = await Product.findOneAndUpdate({ slug: m.slug }, doc, { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true });
    // SEO is generated from the product data, the same way Admin saves do
    await Product.updateOne({ _id: bySlug[m.slug]._id }, { $set: { seo: await buildProductSeo(bySlug[m.slug].toObject()) } });
    console.log(`  ✓ ${m.name.padEnd(16)} ${inr(priceFrom).padStart(10)}  ${range.label} km  ${imgs.length} images`);
  }

  }

  if (want('home')) {
  // Demo products are archived (kept for reference), their colour variants switched off
  const demo = await Product.find({ slug: { $nin: MODELS.map((m) => m.slug) } }).select('_id slug');
  await Product.updateMany({ _id: { $in: demo.map((d) => d._id) } }, { status: 'archived', featured: false });
  await ProductVariant.updateMany({ product: { $in: demo.map((d) => d._id) } }, { status: 'inactive' });
  console.log(`  archived ${demo.length} demo listings`);

  // ---- homepage & media --------------------------------------------------
  const featured = MODELS.filter((m) => m.featured).sort((a, b) => a.sortOrder - b.sortOrder).map((m) => bySlug[m.slug]._id);
  await HomepageSection.updateMany({ type: { $in: ['featured_products', 'product_showcase', 'smart_ecosystem'] } }, { productIds: featured });

  // Section copy that referred to demo listings, bikes or generated showroom images
  const SECTION_COPY = {
    featured_products: { subtitle: 'Our most-asked-for Tunwal models — real specifications, range and battery details.' },
    category_grid: { eyebrow: 'The Tunwal range', subtitle: 'Electric scooters for the daily commute, three-wheelers for independent mobility — see them side by side at our showroom.' },
    product_showcase: { heading: 'See every angle.', subtitle: 'Studio photography of each Tunwal model we sell.' },
    // the client's own showroom photo (24 Dec 2026)
    showroom_experience: { subtitle: 'See the Tunwal range in person, compare models side by side and take a test ride with an advisor who knows each one.', image: { url: '/assets/showroom/showroom-floor.webp', alt: 'Tunwal electric scooters on the Balaji EV Motors showroom floor', publicId: '' } },
    testimonials: { subtitle: 'What our customers say after riding home.' },
    gallery: { eyebrow: 'The Tunwal range', heading: 'Up close.', subtitle: 'Product photography of the models we sell.' },
    faq: { image: { url: '/assets/lifestyle/tunwal-rider-rain.webp', alt: 'Rider on a Tunwal electric scooter', publicId: '' } },
    brand_story: { image: { url: '/assets/lifestyle/tunwal-riders-beach.webp', alt: 'Riders on Tunwal electric scooters', publicId: '' } }
  };
  for (const [type, set] of Object.entries(SECTION_COPY)) await HomepageSection.updateMany({ type }, set);

  // Two hero banners, each with a poster made from the studio cut-outs
  // (frontend/tools/banner-posters). Only one hero shows at a time: the range hero is
  // published; the utility campaign is ready to swap in from Admin → Banners.
  const poster = (name, alt) => ({
    desktopImage: { url: `/assets/banners/${name}-desktop.webp`, alt, publicId: '' },
    mobileImage: { url: `/assets/banners/${name}-mobile.webp`, alt, publicId: '' }
  });
  const HEROES = [
    {
      internalName: 'hero-main-flagship',
      title: 'Tunwal range hero',
      placement: 'hero',
      heroStyle: 'studio', // the hero rotates the featured models; the poster is its Admin preview and fallback
      eyebrow: DISTRIBUTOR_LINE,
      heading: 'The Future Moves Electric.',
      subtitle: 'The full Tunwal range of electric scooters and three-wheelers — with test rides, honest advice and service under one roof.',
      ...poster('tunwal-range', 'Tunwal Lithino Pro, Storm XL and Roma N electric scooters'),
      buttonOneText: 'Explore Vehicles',
      buttonOneUrl: '/electric-vehicles',
      buttonTwoText: 'Visit Showroom',
      buttonTwoUrl: SHOWROOM.mapsUrl,
      status: 'published',
      displayOrder: 1
    },
    {
      internalName: 'hero-showroom-slide',
      title: 'Three-wheelers campaign',
      placement: 'hero',
      heroStyle: 'photo',
      eyebrow: 'Tunwal three-wheelers',
      heading: 'Built for Every Errand.',
      subtitle: 'Storm Advance three-wheelers with reverse gear and easy, low-step boarding — no driving licence needed.',
      ...poster('tunwal-utility', 'Tunwal Storm Advance 1, Storm Advance 2 and E-Boat'),
      buttonOneText: 'See Three-Wheelers',
      buttonOneUrl: '/categories/electric-three-wheelers',
      buttonTwoText: 'Storm Advance 2',
      buttonTwoUrl: '/electric-vehicles/storm-advance-2',
      status: 'draft',
      displayOrder: 2
    }
  ];
  for (const h of HEROES) await Banner.findOneAndUpdate({ internalName: h.internalName }, h, { upsert: true, setDefaultsOnInsert: true });
  await Banner.updateMany({ placement: 'hero', internalName: { $nin: HEROES.map((h) => h.internalName) } }, { status: 'draft' });
  await Banner.updateMany({ placement: 'promo' }, {
    desktopImage: { url: '/assets/lifestyle/tunwal-riders-country-road.webp', alt: 'Riders on Tunwal electric scooters', publicId: '' },
    mobileImage: { url: '/assets/lifestyle/tunwal-riders-country-road.webp', alt: 'Riders on Tunwal electric scooters', publicId: '' },
    buttonOneUrl: '/book-test-ride'
  });

  // Gallery: the old renders weren't Balaji photographs. Replace with labelled
  // Tunwal product photography until real showroom/delivery photos are added.
  await Gallery.updateMany({ 'image.url': /^\/images\// }, { isActive: false });
  // Every photo we hold, in three groups. The first 12 (what the homepage strip shows)
  // alternate riding photos with a three-quarter view of each model.
  const LIFESTYLE_CAPTIONS = {
    'tunwal-riders-country-road': 'Riding out on a country road',
    'tunwal-riders-monsoon': 'A monsoon ride',
    'tunwal-rider-rain': 'Out in the rain',
    'tunwal-rider-home': 'Parked at home',
    'tunwal-rider-forest-road': 'Through the forest road',
    'tunwal-riders-beach': 'Along the beach',
    'tunwal-rider-highway': 'On the open road'
  };
  const cap = (t) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : '');
  const photo = (m, e) => ({
    title: `Tunwal ${m.name}`,
    caption: cap(e.alt.split('— ')[1] || ''),
    category: e.kind === 'detail' ? 'details' : 'vehicle_displays',
    image: { url: e.url, alt: e.alt, publicId: '', width: e.width, height: e.height }
  });
  const road = IMAGES.lifestyle.map((e) => {
    const key = e.url.split('/').pop().replace('.webp', '');
    return { title: 'On the road', caption: LIFESTYLE_CAPTIONS[key] || 'Tunwal riders', category: 'on_the_road', image: { url: e.url, alt: `Riders on Tunwal electric scooters — ${(LIFESTYLE_CAPTIONS[key] || '').toLowerCase()}`, publicId: '', width: e.width, height: e.height } };
  });
  const views = MODELS.map((m) => (IMAGES.products[m.slug] || []).filter((x) => x.kind === 'gallery').map((e) => photo(m, e)));
  const details = MODELS.flatMap((m) => (IMAGES.products[m.slug] || []).filter((x) => x.kind === 'detail').map((e) => photo(m, e)));
  const lead = views.map((v) => v.shift()).filter(Boolean);
  const gallery = [];
  for (let i = 0; i < Math.max(lead.length, road.length); i++) {
    if (road[i]) gallery.push(road[i]);
    if (lead[i]) gallery.push(lead[i]);
  }
  // rest: take one photo from each model in turn, so neighbouring tiles differ
  const queues = MODELS.map((m, i) => [...views[i], ...details.filter((d) => d.title === `Tunwal ${m.name}`)]);
  while (queues.some((q) => q.length)) queues.forEach((q) => q.length && gallery.push(q.shift()));
  gallery.forEach((g, i) => { g.sortOrder = i + 1; g.isActive = true; });
  for (const g of gallery) await Gallery.findOneAndUpdate({ 'image.url': g.image.url }, g, { upsert: true, setDefaultsOnInsert: true });

  }

  if (want('features')) {
  // Technology features — what the range actually offers, with real photos
  const tech = [
    { icon: 'battery', heading: 'Dependable lead-acid batteries', description: 'Every model we sell runs on a lead-acid battery — proven, affordable and easy to service or replace at our workshop.', image: '/assets/products/lithino-pro/lithino-pro-side.webp' },
    { icon: 'zap', heading: 'Charge at home', description: 'All models charge from a standard household socket in about 7–8 hours.', image: '/assets/lifestyle/tunwal-rider-home.webp' },
    { icon: 'gauge', heading: 'No licence, no registration', description: 'The range is low-speed (25 km/h top speed), so riders need no driving licence and the vehicle needs no registration.', image: '/assets/lifestyle/tunwal-rider-forest-road.webp' },
    { icon: 'shield', heading: 'Built for everyday roads', description: 'Alloy wheels, tubeless tyres with auto cut-off and IP65 water resistance across the range.', image: '/assets/products/alfa-pro/alfa-pro-side.webp' },
    { icon: 'lock', heading: 'Practical details', description: 'USB charging, remote lock key and anti-theft alarm on most models — we will show you which model has what.', image: '/assets/products/storm-xl/storm-xl-handlebar.webp' }
  ];
  await Feature.deleteMany({ group: 'technology' });
  await Feature.insertMany(tech.map((t, i) => ({ group: 'technology', icon: t.icon, heading: t.heading, description: t.description, image: { url: t.image, alt: t.heading, publicId: '' }, sortOrder: i + 1, isActive: true })));

  }

  if (want('home')) {
  // Testimonials: demo entries are hidden; only real customer reviews should be approved.
  await Testimonial.updateMany({ isDemoData: true }, { status: 'hidden' });

  }

  if (want('faqs')) {
  // FAQs about the range (general, verifiable). Earlier wordings are switched off.
  const RETIRED_FAQS = [
    'Is Balaji EV Motors an authorised Tunwal dealer?',
    'Are the prices on the website on-road prices?',
    'Lead-acid or lithium-ion — which should I choose?'
  ];
  await FAQ.updateMany({ question: { $in: RETIRED_FAQS } }, { isActive: false });
  const faqs = [
    { question: 'Is Balaji EV Motors an authorised Tunwal distributor?', answer: 'Yes. Balaji EV Motors is the official distributor of Tunwal E-Motors Limited for South Gujarat — we sell, register warranty for and service the Tunwal range.', category: 'General' },
    { question: 'Do Tunwal scooters need a licence or registration?', answer: 'The Tunwal models we sell are low-speed EVs with a 25 km/h top speed, so they need no driving licence and no vehicle registration.', category: 'Buying' },
    { question: 'How do I get the price of a Tunwal model?', answer: 'Call, WhatsApp or visit our showroom. The on-road price depends on the model, insurance, accessories and current offers, so we give you an exact quote.', category: 'Buying' },
    { question: 'What battery do your Tunwal models use?', answer: 'Every model we sell runs on a lead-acid battery that charges from a household socket in about 7–8 hours. We service and replace batteries at our workshop.', category: 'Battery' }
  ];
  for (const [i, f] of faqs.entries()) await FAQ.findOneAndUpdate({ question: f.question }, { ...f, sortOrder: i + 1, isActive: true }, { upsert: true, setDefaultsOnInsert: true });

  }

  if (want('home')) {
  // Links: /vehicles moved to /electric-vehicles
  for (const menu of await NavigationMenu.find()) {
    const fix = (items = []) => items.forEach((it) => {
      if (it.url === '/vehicles') { it.url = '/electric-vehicles'; if (it.label === 'All Vehicles') it.label = 'All Tunwal Models'; }
      fix(it.children);
    });
    fix(menu.items);
    menu.markModified('items');
    await menu.save();
  }

  }

  if (want('settings')) {
  // Business identity and showroom
  const settings = await WebsiteSetting.findOne({ key: 'global' });
  if (settings) {
    settings.tagline = DISTRIBUTOR_LINE;
    settings.address = SHOWROOM.address;
    settings.city = SHOWROOM.city;
    settings.googleMapsLink = SHOWROOM.mapsUrl;
    // Placeholder contact details from the first build send customers nowhere: cleared
    // until the business supplies its own (the site hides empty ones).
    for (const k of PLACEHOLDER_CONTACT_KEYS) if (isPlaceholderContact(k, settings[k])) settings[k] = '';
    if (!settings.contactPhone) settings.contactPhone = SHOWROOM.phone;
    if (!settings.alternatePhone) settings.alternatePhone = SHOWROOM.alternatePhone;
    // placeholder social links (bare domains) are cleared until real profiles are given
    const social = settings.social?.toObject?.() || settings.social || {};
    for (const [k, v] of Object.entries(social)) if (/^https?:\/\/(www\.)?[a-z]+\.com\/?$/i.test(String(v || ''))) social[k] = '';
    settings.social = social;
    settings.markModified('social');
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
    await settings.save();
  }

  }

  if (want('home')) {
  // Blog covers and page heroes: real photography instead of generated images
  const BLOG_COVERS = {
    'choose-right-electric-scooter-daily-commute': '/assets/lifestyle/tunwal-rider-forest-road.webp',
    'home-charging-basics-safe-habits': '/assets/lifestyle/tunwal-rider-home.webp',
    'ev-maintenance-vs-petrol-vehicles': '/assets/lifestyle/tunwal-riders-country-road.webp'
  };
  for (const [slug, url] of Object.entries(BLOG_COVERS)) {
    await mongoose.connection.db.collection('blogs').updateOne({ slug }, { $set: { 'featuredImage.url': url, 'featuredImage.alt': 'Rider on a Tunwal electric scooter' } });
  }
  await mongoose.connection.db.collection('websitepages').updateOne({ slug: 'about' }, { $set: { 'heroImage.url': '/assets/lifestyle/tunwal-riders-country-road.webp', 'heroImage.alt': 'Riders on Tunwal electric scooters' } });
  await mongoose.connection.db.collection('websitepages').updateOne({ slug: 'service-support' }, { $set: { 'heroImage.url': '/assets/lifestyle/tunwal-rider-forest-road.webp', 'heroImage.alt': 'Rider on a Tunwal electric scooter' } });

  }

  console.log(`Tunwal catalogue applied${ONLY.length ? ` (${ONLY.join(', ')})` : ''}.`);
  await mongoose.disconnect();
}

run().catch(async (e) => {
  console.error(e);
  await mongoose.disconnect();
  process.exit(1);
});
