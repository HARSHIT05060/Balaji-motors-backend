// The three ready-made homepage hero banners. One is live at a time; switch between them in
// Admin → Homepage Banners → "Show on homepage". Images come from
// frontend/tools/banner-posters. Used by seeds/tunwal-catalogue.js and
// seeds/hero-banners-2026-12-29.js.
const { SHOWROOM, DISTRIBUTOR_LINE } = require('./tunwal-catalogue');

const poster = (name, alt) => ({
  desktopImage: { url: `/assets/banners/${name}-desktop.webp`, alt, publicId: '' },
  mobileImage: { url: `/assets/banners/${name}-mobile.webp`, alt, publicId: '' }
});

const HEROES = [
  {
    internalName: 'hero-main-flagship',
    title: 'Hero 1 — Tunwal range (rotating models)',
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
    displayOrder: 0
  },
  {
    internalName: 'hero-showroom-slide',
    title: 'Hero 2 — Three-wheelers',
    placement: 'hero',
    heroStyle: 'photo',
    eyebrow: 'Storm Advance three-wheelers',
    heading: 'Built for Every Errand.',
    subtitle: 'Storm Advance three-wheelers with reverse gear and easy, low-step boarding — no driving licence needed.',
    ...poster('tunwal-three-wheelers', 'Tunwal Storm Advance 2 and Storm Advance 1 electric three-wheelers'),
    buttonOneText: 'See Three-Wheelers',
    buttonOneUrl: '/categories/electric-three-wheelers',
    buttonTwoText: 'Book a Test Ride',
    buttonTwoUrl: '/book-test-ride',
    status: 'draft',
    displayOrder: 1
  },
  {
    internalName: 'hero-everyday-riders',
    title: 'Hero 3 — Riders on the road',
    placement: 'hero',
    heroStyle: 'photo',
    eyebrow: 'Electric scooters',
    heading: 'Every Day, Electric.',
    subtitle: 'Tunwal electric scooters for work, errands and weekends. Come and ride one at our Surat showroom.',
    ...poster('tunwal-riders', 'Riders on Tunwal electric scooters on a country road'),
    buttonOneText: 'See Electric Scooters',
    buttonOneUrl: '/categories/electric-scooters',
    buttonTwoText: 'Book a Test Ride',
    buttonTwoUrl: '/book-test-ride',
    status: 'draft',
    displayOrder: 2
  }
];

module.exports = { HEROES };
