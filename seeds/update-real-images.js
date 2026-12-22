require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const {
  Banner,
  HomepageSection,
  Product,
  ProductVariant,
  Category,
  Feature,
  Gallery,
  Blog,
  WebsitePage
} = require('../models');

const MAP = {
  '/images/hero-scooter.svg': '/images/hero-scooter.jpg',
  '/images/showroom.svg': '/images/hero-showroom.jpg',
  '/images/lineup-trio.svg': '/images/lineup-trio.jpg',
  '/images/scooter-silver.svg': '/images/scooter-silver.jpg',
  '/images/scooter-emerald.svg': '/images/scooter-emerald.jpg',
  '/images/scooter-pearl.svg': '/images/scooter-pearl.jpg',
  '/images/scooter-rear.svg': '/images/scooter-shield-rear.jpg',
  '/images/scooter-shield-rear.svg': '/images/scooter-shield-rear.jpg',
  '/images/cockpit.svg': '/images/cockpit.jpg',
  '/images/cat-charging.svg': '/images/charging.jpg',
  '/images/cat-battery.svg': '/images/battery-pack.jpg'
};

function swap(url) {
  return MAP[url] || url;
}

async function run() {
  await connectDB();

  // 1. Banners — put hero-scooter.jpg as Slide 1 (flagship hero) and hero-showroom.jpg as Slide 2
  const banners = await Banner.find();
  for (const b of banners) {
    if (b.internalName === 'hero-main-flagship') {
      b.desktopImage = { url: '/images/hero-scooter.jpg', alt: 'Balaji EV Motors Flagship Electric Scooter' };
      b.mobileImage = { url: '/images/scooter-silver.jpg', alt: 'Balaji EV Scooter' };
      b.productImage = { url: '/images/hero-scooter.jpg', alt: 'Electric Scooter' };
      b.displayOrder = 0;
      b.overlayOpacity = 0.22;
    } else if (b.internalName === 'hero-showroom-slide') {
      b.desktopImage = { url: '/images/hero-showroom.jpg', alt: 'Balaji EV Motors Showroom' };
      b.mobileImage = { url: '/images/hero-showroom.jpg', alt: 'Balaji EV Motors Showroom' };
      b.displayOrder = 1;
      b.overlayOpacity = 0.28;
    } else if (b.placement === 'promo') {
      b.desktopImage = { url: '/images/lineup-trio.jpg', alt: 'Balaji EV Motors Lineup' };
      b.overlayOpacity = 0.35;
    }
    await b.save();
  }

  // 2. Homepage Sections
  const sections = await HomepageSection.find();
  for (const s of sections) {
    if (s.key === 'aeroflux-brand-flow') {
      s.image = { url: '/images/lineup-trio.jpg', alt: 'Balaji EV Electric Scooter Trio Lineup' };
    } else if (s.key === 'aeroflux-showroom-hub') {
      s.image = { url: '/images/hero-showroom.jpg', alt: 'Balaji EV Motors Showroom Experience' };
    } else if (s.key === 'faq') {
      s.image = { url: '/images/scooter-pearl.jpg', alt: 'Pearl Ivory Electric Scooter' };
    } else if (s.image?.url) {
      s.image.url = swap(s.image.url);
    }
    await s.save();
  }

  // 3. Categories
  const categories = await Category.find();
  for (const c of categories) {
    if (c.image?.url) {
      c.image.url = swap(c.image.url);
      await c.save();
    }
  }

  // 4. Products
  const products = await Product.find();
  for (const p of products) {
    let changed = false;
    if (p.slug === 'demo-scooter-prime') {
      p.images = [
        { url: '/images/scooter-silver.jpg', alt: 'Lunar Silver 3/4 View', type: 'main', sortOrder: 0 },
        { url: '/images/cockpit.jpg', alt: 'Smart Digital Cockpit', type: 'detail', sortOrder: 1 },
        { url: '/images/charging.jpg', alt: 'Fast Charging Port', type: 'lifestyle', sortOrder: 2 },
        { url: '/images/scooter-shield-rear.jpg', alt: 'Rear Profile & Protection', type: 'rear', sortOrder: 3 }
      ];
      changed = true;
    } else if (p.slug === 'demo-city-commuter') {
      p.images = [
        { url: '/images/scooter-emerald.jpg', alt: 'Forest Emerald View', type: 'main', sortOrder: 0 },
        { url: '/images/scooter-pearl.jpg', alt: 'Pearl Ivory View', type: 'side', sortOrder: 1 }
      ];
      changed = true;
    } else if (p.slug === 'modular-lfp-battery-pack') {
      p.images = [{ url: '/images/battery-pack.jpg', alt: 'Modular LFP Battery Pack', type: 'main', sortOrder: 0 }];
      changed = true;
    } else if (p.slug === 'smart-home-ev-charger') {
      p.images = [{ url: '/images/charging.jpg', alt: 'Smart Fast Charger', type: 'main', sortOrder: 0 }];
      changed = true;
    } else if (Array.isArray(p.images)) {
      p.images.forEach((im) => {
        const next = swap(im.url);
        if (next !== im.url) { im.url = next; changed = true; }
      });
    }
    if (changed) await p.save();
  }

  // 5. Variants (strict per-colour isolation!)
  const variants = await ProductVariant.find();
  for (const v of variants) {
    const color = (v.color?.name || v.name || '').toLowerCase();
    if (color.includes('silver')) {
      v.mainImage = { url: '/images/scooter-silver.jpg', alt: 'Lunar Silver' };
      v.images = [
        { url: '/images/scooter-silver.jpg', alt: 'Lunar Silver 3/4 View', sortOrder: 0 },
        { url: '/images/scooter-shield-rear.jpg', alt: 'Lunar Silver Rear View', sortOrder: 1 },
        { url: '/images/cockpit.jpg', alt: 'Lunar Silver Cockpit', sortOrder: 2 }
      ];
    } else if (color.includes('emerald')) {
      v.mainImage = { url: '/images/scooter-emerald.jpg', alt: 'Forest Emerald' };
      v.images = [
        { url: '/images/scooter-emerald.jpg', alt: 'Forest Emerald 3/4 View', sortOrder: 0 },
        { url: '/images/charging.jpg', alt: 'Fast Charging Close-up', sortOrder: 1 }
      ];
    } else if (color.includes('pearl') || color.includes('ivory') || color.includes('white')) {
      v.mainImage = { url: '/images/scooter-pearl.jpg', alt: 'Pearl Ivory' };
      v.images = [{ url: '/images/scooter-pearl.jpg', alt: 'Pearl Ivory Studio View', sortOrder: 0 }];
    } else if (v.mainImage?.url) {
      v.mainImage.url = swap(v.mainImage.url);
      if (v.images?.length) v.images.forEach((im) => { im.url = swap(im.url); });
    }
    await v.save();
  }

  // 6. Features
  const features = await Feature.find();
  for (const f of features) {
    if (f.image?.url) {
      f.image.url = swap(f.image.url);
      await f.save();
    }
  }

  // 7. Gallery
  const gallery = await Gallery.find();
  for (const g of gallery) {
    if (g.image?.url) {
      g.image.url = swap(g.image.url);
      await g.save();
    }
  }

  // 8. Blogs
  const blogs = await Blog.find();
  for (const b of blogs) {
    if (b.featuredImage?.url) {
      b.featuredImage.url = swap(b.featuredImage.url);
      await b.save();
    }
  }

  // 9. WebsitePages
  const pages = await WebsitePage.find();
  for (const pg of pages) {
    if (pg.heroImage?.url) {
      pg.heroImage.url = swap(pg.heroImage.url);
      await pg.save();
    }
  }

  console.log('Successfully wired all 10 photorealistic EV photos across MongoDB!');
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
