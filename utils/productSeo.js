// Builds a product's SEO fields from its own data, so nobody has to type them in Admin.
// Runs on every create and update; uses only facts already on the product (name, brand,
// category, prices, range, speed, battery), so it never claims anything the page doesn't.
const { Category, Brand } = require('../models');

const inr = (n) => `₹${Number(n).toLocaleString('en-IN')}`;
const clip = (s, max) => {
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ') > max * 0.6 ? cut.lastIndexOf(' ') : cut.length).replace(/[\s,.;:—–-]+$/, '')}…`;
};
const unique = (arr) => [...new Set(arr.map((s) => String(s || '').trim().toLowerCase()).filter(Boolean))];

// Singular, lower-case noun for the product: "electric scooter", "electric three-wheeler"…
function nounFor(categoryName = '', productType = 'vehicle') {
  const c = categoryName.toLowerCase();
  if (c.includes('three')) return 'electric three-wheeler';
  if (c.includes('commercial') || c.includes('utility')) return 'utility electric vehicle';
  if (c.includes('scooter')) return 'electric scooter';
  if (c.includes('bike') || c.includes('motorcycle')) return 'electric motorcycle';
  if (productType === 'battery') return 'EV battery';
  if (productType === 'charger') return 'EV charger';
  if (productType === 'accessory') return 'EV accessory';
  return categoryName ? categoryName.toLowerCase().replace(/s$/, '') : 'electric vehicle';
}

function lowestPrice(p) {
  const builds = (p.configurations || []).map((c) => Number(c.exShowroomPrice)).filter((n) => n > 0);
  if (builds.length) return Math.min(...builds);
  const pr = p.pricing || {};
  return [pr.startingPrice, pr.exShowroomPrice, pr.offerPrice, pr.regularPrice].map(Number).find((n) => n > 0) || null;
}

async function buildProductSeo(p) {
  const [category, brand] = await Promise.all([
    p.category && !p.category.name ? Category.findById(p.category).select('name slug').lean() : p.category,
    p.brand && !p.brand.name ? Brand.findById(p.brand).select('name').lean() : p.brand
  ]);
  const site = (process.env.SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
  const brandName = (brand?.name || '').replace(/\s*E-?Motors$/i, '').trim(); // "Tunwal E-Motors" → "Tunwal"
  const full = [brandName, p.name].filter(Boolean).join(' ');
  const noun = nounFor(category?.name, p.productType);
  const price = lowestPrice(p);
  const multi = (p.configurations || []).length > 1;
  const ks = p.keySpecs || {};
  const range = ks.rangeLabel || (ks.rangeKm ? `${ks.rangeKm} km` : '');
  const speed = ks.maxSpeed ? `${ks.maxSpeed} km/h` : '';
  const battery = unique((p.configurations || []).map((c) => c.batteryType)).join(' or ') || (ks.batteryType || '').toLowerCase();

  // Title (the site adds " | Balaji EV Motors"): what people search for — model, price, specs.
  const title = clip(`${full} Price, Range & Specs`, 60);

  const facts = [
    price && `${multi ? 'from ' : ''}${inr(price)} ex-showroom`,
    range && `${range} range`,
    speed && speed,
    battery && battery
  ].filter(Boolean);
  const description = clip(
    `${full} ${noun}${facts.length ? ` — ${facts.join(', ')}` : ''}. Book a test ride at Balaji EV Motors.`,
    160
  );

  const keywords = unique([
    full,
    `${full} price`,
    `${full} range`,
    `${full} specifications`,
    `${full} on road price`,
    p.name,
    brandName && `${brandName} ${noun}`,
    noun,
    category?.name,
    battery && `${battery} ${noun}`,
    ks.maxSpeed && ks.maxSpeed <= 25 && `no licence ${noun}`,
    'Balaji EV Motors'
  ]).slice(0, 14);

  const mainImage = (p.images || []).find((i) => i.type === 'main') || (p.images || [])[0];
  const canonicalUrl = `${site}/electric-vehicles/${p.slug}`;
  const ogImage = mainImage?.url ? (mainImage.url.startsWith('http') ? mainImage.url : `${site}${mainImage.url}`) : '';

  return { title, description, keywords, canonicalUrl, ogImage, auto: true };
}

module.exports = { buildProductSeo, lowestPrice };
