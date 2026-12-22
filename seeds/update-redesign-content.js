// Applies the 2026 redesign copy to the CMS: hero headline/CTAs and the
// header navigation structure from the redesign brief. Safe to re-run.
// Everything here stays editable afterwards in /admin (Banners, Navigation).
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { Banner, NavigationMenu } = require('../models');

async function run() {
  await connectDB();

  const hero = await Banner.findOne({ placement: 'hero', status: 'published' }).sort({ displayOrder: 1 });
  if (hero) {
    hero.eyebrow = 'Balaji EV Motors · Electric Mobility';
    hero.heading = 'The Future Moves Electric.';
    hero.subtitle = 'Discover smarter, cleaner and more exciting ways to move with Balaji EV Motors.';
    hero.buttonOneText = 'Explore Our Vehicles';
    hero.buttonOneUrl = '/vehicles';
    hero.buttonTwoText = 'Book a Test Ride';
    hero.buttonTwoUrl = '/book-test-ride';
    await hero.save();
    console.log('Hero banner updated:', hero._id.toString());
  } else {
    console.log('No published hero banner found — skipped.');
  }

  const items = [
    { label: 'Home', url: '/', order: 1 },
    {
      label: 'Electric Vehicles',
      url: '/vehicles',
      order: 2,
      children: [
        { label: 'All Vehicles', url: '/vehicles', order: 1 },
        { label: 'Compare Models', url: '/compare', order: 2 },
        { label: 'Technology', url: '/technology', order: 3 }
      ]
    },
    { label: 'Batteries & Accessories', url: '/batteries-accessories', order: 3 },
    { label: 'Services', url: '/service-support', order: 4 },
    { label: 'About Us', url: '/about', order: 5 },
    { label: 'Gallery', url: '/gallery', order: 6 },
    { label: 'Contact', url: '/contact', order: 7 }
  ].map((i) => ({ isEnabled: true, isExternal: false, children: [], ...i, children: (i.children || []).map((c) => ({ isEnabled: true, isExternal: false, ...c })) }));

  const res = await NavigationMenu.updateOne({ location: 'header' }, { $set: { items } });
  console.log('Header navigation updated:', res.modifiedCount);

  await mongoose.connection.close();
}

run().catch(async (err) => {
  console.error(err);
  await mongoose.connection.close();
  process.exit(1);
});
