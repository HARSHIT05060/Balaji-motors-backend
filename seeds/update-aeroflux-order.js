require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { HomepageSection, Product } = require('../models');

async function updateOrder() {
  await connectDB();
  const products = await Product.find({ status: 'published', productType: 'vehicle' })
    .sort({ featured: -1, sortOrder: 1 })
    .limit(3)
    .lean();
  const featuredIds = products.map((p) => p._id);

  // Replace homepage sections with the EXACT AeroFlux 1/5 -> 2/5 -> 3/5 -> 4/5 sequence
  await HomepageSection.deleteMany({});

  const sections = [
    {
      key: 'aeroflux-hero',
      title: '1. Hero Banner (AeroFlux 1/5 Top)',
      type: 'hero_banner',
      theme: 'dark',
      displayOrder: 0,
      isEnabled: true
    },
    {
      key: 'aeroflux-brand-flow',
      title: '2. Ride the City — Trio Lineup (AeroFlux 1/5 Bottom)',
      type: 'brand_story',
      eyebrow: 'DESIGNED TO FLOW',
      heading: 'Ride the city. Elevate every day.',
      subtitle: 'From short hops to daily journeys, Balaji EV Motors brings performance, comfort, and clarity to the way you move.',
      description: 'Clean electric vehicles backed by honest showroom advice, genuine battery guidance, and dependable local service.',
      image: { url: '/images/lineup-trio.svg', alt: 'Balaji EV Electric Scooter Lineup' },
      ctaText: 'See the lineup',
      ctaUrl: '/vehicles',
      theme: 'light',
      displayOrder: 1,
      isEnabled: true
    },
    {
      key: 'aeroflux-models',
      title: '3. Built for Every You + Innovation (AeroFlux 2/5)',
      type: 'featured_products',
      eyebrow: 'OUR MODELS',
      heading: 'Built for Every You.',
      subtitle: 'Three distinct expressions. Same future-forward electric DNA. Demo listings — update verified stock in Admin > Products.',
      ctaText: 'Compare Models',
      ctaUrl: '/compare',
      productIds: featuredIds,
      productLimit: 3,
      theme: 'dark',
      displayOrder: 2,
      isEnabled: true
    },
    {
      key: 'aeroflux-ecosystem',
      title: '4. Smart Ride Ecosystem (AeroFlux 3/5)',
      type: 'smart_ecosystem',
      eyebrow: 'SMART RIDE ECOSYSTEM',
      heading: 'Connected. Intelligent. Effortless.',
      subtitle: 'Balaji EV Motors connects you, your ride, and your city. One ecosystem. Total confidence.',
      description: 'Monitor battery health, ride modes, and service schedules at a glance with clear electric telemetry designed for everyday riders.',
      ctaText: 'Explore Technology',
      ctaUrl: '/technology',
      productIds: featuredIds.slice(0, 1),
      theme: 'dark',
      displayOrder: 3,
      isEnabled: true
    },
    {
      key: 'aeroflux-showroom-hub',
      title: '5. Experience Showroom, Journal & Ownership (AeroFlux 4/5)',
      type: 'showroom_experience',
      eyebrow: 'VISIT. DISCOVER. BELONG.',
      heading: 'Experience Balaji EV.',
      subtitle: 'Step into the future of urban mobility. Visit our showroom, explore real stories, and book a personalized test ride.',
      image: { url: '/images/showroom.svg', alt: 'Balaji EV Motors Showroom Experience' },
      ctaText: 'Book Your Visit',
      ctaUrl: '/book-test-ride',
      theme: 'dark',
      displayOrder: 4,
      isEnabled: true
    },
    {
      key: 'categories',
      title: '6. Browse Categories',
      type: 'category_grid',
      eyebrow: 'BROWSE BY CATEGORY',
      heading: 'One Showroom. Every Journey.',
      subtitle: 'Electric scooters, bikes, three-wheelers, genuine batteries, and accessories.',
      theme: 'light',
      displayOrder: 5,
      isEnabled: true
    },
    {
      key: 'showcase',
      title: '7. Interactive Colour Showcase',
      type: 'product_showcase',
      eyebrow: 'SIGNATURE SPOTLIGHT',
      heading: 'Switch Colours. See Every Angle.',
      subtitle: 'Select a colour finish to inspect its dedicated studio preview.',
      productIds: featuredIds.slice(0, 1),
      theme: 'light',
      displayOrder: 6,
      isEnabled: true
    },
    {
      key: 'why-choose-us',
      title: '8. Why Choose Balaji EV Motors',
      type: 'why_choose_us',
      eyebrow: 'THE BALAJI PROMISE',
      heading: 'Why Riders Choose Balaji EV.',
      subtitle: 'Honest recommendations, test ride availability, battery care, and after-sales support.',
      theme: 'light',
      displayOrder: 7,
      isEnabled: true
    },
    {
      key: 'testimonials',
      title: '9. Customer Testimonials',
      type: 'testimonials',
      eyebrow: 'RIDER VOICES',
      heading: 'Stories from our community.',
      subtitle: 'Placeholder testimonials — replace with verified customer feedback in Admin > Testimonials.',
      theme: 'light',
      displayOrder: 8,
      isEnabled: true
    },
    {
      key: 'gallery',
      title: '10. Showroom Gallery',
      type: 'gallery',
      eyebrow: 'INSIDE THE SHOWROOM',
      heading: 'Visit the Space.',
      subtitle: 'Vehicle displays, studio finishes, and charging demonstrations.',
      ctaText: 'View Full Gallery',
      ctaUrl: '/gallery',
      theme: 'dark',
      displayOrder: 9,
      isEnabled: true
    },
    {
      key: 'faq',
      title: '11. Frequently Asked Questions',
      type: 'faq',
      eyebrow: 'BEFORE YOU RIDE',
      heading: 'Everything you need to know.',
      subtitle: 'Answers on charging, test rides, warranties, and servicing.',
      image: { url: '/images/scooter-pearl.svg', alt: 'Electric Scooter FAQ' },
      theme: 'light',
      displayOrder: 10,
      isEnabled: true
    },
    {
      key: 'contact-cta',
      title: '12. Showroom Location & Contact',
      type: 'contact_cta',
      eyebrow: 'VISIT BALAJI EV MOTORS',
      heading: 'Ready to move electric?',
      subtitle: 'Reach out by phone, WhatsApp, or visit our showroom.',
      theme: 'dark',
      displayOrder: 11,
      isEnabled: true
    }
  ];

  await HomepageSection.insertMany(sections);
  console.log(`Updated homepage to exact AeroFlux order (${sections.length} sections)!`);
  await mongoose.disconnect();
}

updateOrder().catch((err) => {
  console.error(err);
  process.exit(1);
});
