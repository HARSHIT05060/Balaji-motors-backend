/**
 * Replaces the demo catalogue with the Tunwal E-Motors range sold by
 * Balaji EV Motors (authorised dealer). Safe to re-run: upserts by slug/SKU.
 *
 *  - Products, categories and brand from seeds/data/tunwal-catalogue.js
 *  - Images from seeds/data/tunwal-images.json (self-hosted under /assets)
 *  - Demo products/brands/testimonials archived, not deleted
 *  - Homepage media, gallery, technology features and links moved to the real range
 *
 * Run: node seeds/tunwal-catalogue.js
 */
require('dotenv').config();
const mongoose = require('mongoose');
const {
  Brand, Category, Product, ProductVariant, Banner, Gallery, Feature, Testimonial,
  HomepageSection, NavigationMenu, WebsiteSetting, FAQ
} = require('../models');
const { VERIFIED_ON, SITE, COMMON, LISTED_COLOURS, MODELS, CATEGORIES } = require('./data/tunwal-catalogue');
const IMAGES = require('./data/tunwal-images.json');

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

function buildFaqs(m) {
  const cfg = m.configurations;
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
    {
      question: 'What is the on-road price?',
      answer: `The ${m.name} is listed from ${inr(Math.min(...prices))} ex-showroom. Your on-road price depends on the build, accessories, insurance and any offers — call or WhatsApp us for an exact quote.`
    }
  ];
}

async function run() {
  await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);
  const verifiedOn = new Date(VERIFIED_ON);

  // ---- brand -------------------------------------------------------------
  const brand = await Brand.findOneAndUpdate(
    { slug: 'tunwal-e-motors' },
    {
      name: 'Tunwal E-Motors',
      slug: 'tunwal-e-motors',
      description: 'Indian electric two- and three-wheeler manufacturer. Balaji EV Motors is an authorised Tunwal E-Motors dealer.',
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
  const bySlug = {};
  for (const m of MODELS) {
    const cfg = m.configurations.map((c, i) => ({ ...c, topSpeedKmph: COMMON.topSpeedKmph, sortOrder: i }));
    const range = spread(cfg.map((c) => c.rangeKm));
    const priceFrom = Math.min(...cfg.map((c) => c.exShowroomPrice));
    const chemistries = uniq(cfg.map((c) => c.batteryType));
    const charging = uniq(cfg.map((c) => c.chargingTime));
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
        batteryCapacity: m.batteryCapacity,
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
        { label: 'Battery options', value: m.batteryOptions, group: 'Battery & charging' }
      ],
      batteryChargingInfo: `${m.name} runs a ${m.operatingVoltage} system with ${m.batteryOptions.toLowerCase()} batteries (${m.batteryCapacity}). It charges from a standard household socket — lead-acid in about 7–8 hours${chemistries.includes('Lithium-ion') ? ', lithium-ion in about 4–5 hours' : ''}.`,
      warrantyInfo: `${COMMON.warranty[0].toUpperCase()}${COMMON.warranty.slice(1)} from Tunwal E-Motors. Claims, servicing and genuine parts through Balaji EV Motors.`,
      images: imgs,
      videos: m.videos.map((v) => ({ ...v, source: 'youtube', thumbnail: '' })),
      brochure: { url: '', publicId: '', filename: '' },
      faqs: buildFaqs(m),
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
      pendingConfirmation: [...m.pendingConfirmation, LISTED_COLOURS],
      seo: {
        title: `Tunwal ${m.name} — price ${inr(priceFrom)}, ${range.label} km range | Balaji EV Motors`,
        description: `${m.tagline} Tunwal ${m.name}: ${range.label} km claimed range, ${COMMON.topSpeedKmph} km/h, ${chemistries.join(' or ').toLowerCase()} battery, from ${inr(priceFrom)} ex-showroom. Test ride at Balaji EV Motors.`,
        ogImage: imgs[0]?.url || ''
      }
    };
    bySlug[m.slug] = await Product.findOneAndUpdate({ slug: m.slug }, doc, { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true });
    console.log(`  ✓ ${m.name.padEnd(16)} ${inr(priceFrom).padStart(10)}  ${range.label} km  ${imgs.length} images`);
  }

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
    featured_products: { subtitle: 'Our most-asked-for Tunwal models — real specifications and ex-showroom prices.' },
    category_grid: { eyebrow: 'The Tunwal range', subtitle: 'Electric scooters for the daily commute, three-wheelers for independent mobility and utility EVs for work — see them side by side at our showroom.' },
    product_showcase: { heading: 'See every angle.', subtitle: 'Studio photography of each Tunwal model we sell.' },
    // no photograph until real showroom photos are uploaded — the section stages the range instead
    showroom_experience: { subtitle: 'See the Tunwal range in person, compare models side by side and take a test ride with an advisor who knows each one.', image: { url: '', alt: '', publicId: '' } },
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
      eyebrow: 'Authorised Tunwal E-Motors dealer',
      heading: 'The Future Moves Electric.',
      subtitle: 'The full Tunwal range of electric scooters, three-wheelers and utility EVs — with test rides, honest advice and service under one roof.',
      ...poster('tunwal-range', 'Tunwal Lithino Pro, Storm XL and Roma N electric scooters'),
      buttonOneText: 'Explore Vehicles',
      buttonOneUrl: '/electric-vehicles',
      buttonTwoText: 'Book a Test Ride',
      buttonTwoUrl: '/book-test-ride',
      status: 'published',
      displayOrder: 1
    },
    {
      internalName: 'hero-showroom-slide',
      title: 'Three-wheelers & utility campaign',
      placement: 'hero',
      heroStyle: 'photo',
      eyebrow: 'Three-wheelers & utility EVs',
      heading: 'Built for Every Errand.',
      subtitle: 'Storm Advance three-wheelers with reverse gear, and the E-Boat utility EV rated for 150–200 kg — no driving licence needed for any of them.',
      ...poster('tunwal-utility', 'Tunwal Storm Advance 1, Storm Advance 2 and E-Boat'),
      buttonOneText: 'See Three-Wheelers',
      buttonOneUrl: '/categories/electric-three-wheelers',
      buttonTwoText: 'View the E-Boat',
      buttonTwoUrl: '/electric-vehicles/e-boat',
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

  // Technology features — what the range actually offers, with real photos
  const tech = [
    { icon: 'battery', heading: 'Lead-acid or lithium-ion', description: 'Every model has a lead-acid build. Lithino Pro, Storm Advance and E-Boat are also offered with a 30 Ah lithium-ion pack for faster 4–5 hour charging.', image: '/assets/products/lithino-pro/lithino-pro-side.webp' },
    { icon: 'zap', heading: 'Charge at home', description: 'All models charge from a standard household socket — about 7–8 hours for lead-acid, 4–5 hours for lithium-ion.', image: '/assets/lifestyle/tunwal-rider-home.webp' },
    { icon: 'gauge', heading: 'No licence, no registration', description: 'The range is low-speed (25 km/h top speed), so riders need no driving licence and the vehicle needs no registration.', image: '/assets/lifestyle/tunwal-rider-forest-road.webp' },
    { icon: 'shield', heading: 'Built for everyday roads', description: 'Alloy wheels, tubeless tyres with auto cut-off and IP65 water resistance across the range.', image: '/assets/products/alfa-pro/alfa-pro-side.webp' },
    { icon: 'lock', heading: 'Practical details', description: 'USB charging, remote lock key and anti-theft alarm on most models — we will show you which model has what.', image: '/assets/products/storm-xl/storm-xl-handlebar.webp' }
  ];
  await Feature.deleteMany({ group: 'technology' });
  await Feature.insertMany(tech.map((t, i) => ({ group: 'technology', icon: t.icon, heading: t.heading, description: t.description, image: { url: t.image, alt: t.heading, publicId: '' }, sortOrder: i + 1, isActive: true })));

  // Testimonials: demo entries are hidden; only real customer reviews should be approved.
  await Testimonial.updateMany({ isDemoData: true }, { status: 'hidden' });

  // FAQs about the range (general, verifiable)
  const faqs = [
    { question: 'Is Balaji EV Motors an authorised Tunwal dealer?', answer: 'Yes. We are an authorised Tunwal E-Motors dealer — we sell, register warranty for and service the Tunwal range.', category: 'General' },
    { question: 'Do Tunwal scooters need a licence or registration?', answer: 'The Tunwal models we sell are low-speed EVs with a 25 km/h top speed, so they need no driving licence and no vehicle registration.', category: 'Buying' },
    { question: 'Are the prices on the website on-road prices?', answer: 'No — prices shown are Tunwal\'s ex-showroom prices. The on-road price depends on the build, insurance, accessories and current offers. Ask us for an exact quote.', category: 'Buying' },
    { question: 'Lead-acid or lithium-ion — which should I choose?', answer: 'Lead-acid builds cost less up front and take about 7–8 hours to charge. Lithium-ion (offered on selected models) charges in about 4–5 hours and is lighter. We will help you choose based on your daily distance and charging access.', category: 'Battery' }
  ];
  for (const [i, f] of faqs.entries()) await FAQ.findOneAndUpdate({ question: f.question }, { ...f, sortOrder: i + 1, isActive: true }, { upsert: true, setDefaultsOnInsert: true });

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

  // Dealer identity
  const settings = await WebsiteSetting.findOne({ key: 'global' });
  if (settings) {
    settings.tagline = 'Authorised Tunwal E-Motors dealer';
    settings.footer = {
      ...(settings.footer?.toObject?.() || settings.footer || {}),
      aboutText: 'Balaji EV Motors is an authorised Tunwal E-Motors dealer — electric scooters, three-wheelers and utility EVs, with test rides, batteries and after-sales service under one roof.'
    };
    settings.markModified('footer');
    settings.seo = {
      ...(settings.seo?.toObject?.() || settings.seo || {}),
      siteTitle: 'Balaji EV Motors | Authorised Tunwal E-Motors Dealer',
      defaultDescription: 'Authorised Tunwal E-Motors dealer: electric scooters, three-wheelers and utility EVs with ex-showroom prices, comparison, EMI help, test rides and after-sales service.'
    };
    settings.markModified('seo');
    await settings.save();
  }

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

  console.log('Tunwal catalogue applied.');
  await mongoose.disconnect();
}

run().catch(async (e) => {
  console.error(e);
  await mongoose.disconnect();
  process.exit(1);
});
