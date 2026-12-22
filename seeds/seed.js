require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const {
  AdminUser,
  Category,
  Brand,
  Product,
  ProductVariant,
  Banner,
  HomepageSection,
  Feature,
  Testimonial,
  Gallery,
  FAQ,
  BlogCategory,
  Blog,
  WebsitePage,
  NavigationMenu,
  WebsiteSetting,
  Enquiry,
  TestRideBooking,
  ActivityLog
} = require('../models');

async function seed() {
  await connectDB();
  console.log('Seeding Balaji EV Motors database...');

  // Clear existing collections for clean idempotent seed if --reset is passed
  if (process.argv.includes('--reset')) {
    await Promise.all([
      AdminUser.deleteMany({}),
      Category.deleteMany({}),
      Brand.deleteMany({}),
      Product.deleteMany({}),
      ProductVariant.deleteMany({}),
      Banner.deleteMany({}),
      HomepageSection.deleteMany({}),
      Feature.deleteMany({}),
      Testimonial.deleteMany({}),
      Gallery.deleteMany({}),
      FAQ.deleteMany({}),
      BlogCategory.deleteMany({}),
      Blog.deleteMany({}),
      WebsitePage.deleteMany({}),
      NavigationMenu.deleteMany({}),
      WebsiteSetting.deleteMany({}),
      Enquiry.deleteMany({}),
      TestRideBooking.deleteMany({}),
      ActivityLog.deleteMany({})
    ]);
  }

  // 1. Admin User
  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@balajievmotors.com';
  let superAdmin = await AdminUser.findOne({ email: adminEmail });
  if (!superAdmin) {
    superAdmin = await AdminUser.create({
      name: process.env.SEED_ADMIN_NAME || 'Balaji Admin',
      email: adminEmail,
      password: process.env.SEED_ADMIN_PASSWORD || 'BalajiAdmin@2026',
      role: 'super_admin',
      phone: '+91 98765 43210',
      isActive: true
    });
    console.log(`Created Super Admin: ${adminEmail}`);
  }

  // 2. Website Settings
  await WebsiteSetting.findOneAndUpdate(
    { key: 'global' },
    {
      $setOnInsert: {
        key: 'global',
        businessName: 'Balaji EV Motors',
        tagline: 'Move Into A Smarter Tomorrow.',
        contactEmail: 'info@balajievmotors.com',
        contactPhone: '+91 98765 43210',
        whatsappNumber: '919876543210',
        address: 'Balaji EV Motors Showroom, Main Highway Road (Update exact showroom address in Admin Settings)',
        city: 'Update City',
        googleMapsEmbedUrl: '',
        googleMapsLink: 'https://maps.google.com',
        workingHours: 'Mon – Sat: 9:30 AM – 7:30 PM | Sun: 10:00 AM – 4:00 PM',
        social: {
          instagram: 'https://instagram.com',
          facebook: 'https://facebook.com',
          youtube: 'https://youtube.com',
          linkedin: 'https://linkedin.com'
        },
        seo: {
          siteTitle: 'Balaji EV Motors | Electric Scooters, EVs & Service Dealership',
          defaultDescription: 'Explore electric scooters, electric bikes, three-wheelers, batteries, EV accessories, and servicing at Balaji EV Motors. Book a test ride today.'
        },
        header: {
          ctaText: 'Book a Test Ride',
          ctaUrl: '/book-test-ride',
          heroDisplayMode: 'slider'
        },
        footer: {
          aboutText: 'Balaji EV Motors brings next-generation electric mobility, transparent guidance, genuine batteries, and dependable after-sales service to everyday riders.',
          copyrightText: '© 2026 Balaji EV Motors. All rights reserved.'
        },
        emiDefaults: {
          enabled: true,
          interestRate: 9.5,
          tenureMonths: [12, 24, 36, 48],
          defaultTenure: 36,
          minDownPaymentPercent: 10,
          disclaimer: 'EMI calculations are indicative only. Actual interest rates and finance approval depend on the finance provider.'
        },
        whatsappConfig: {
          enabled: true,
          defaultMessage: 'Hello Balaji EV Motors, I would like to enquire about your electric vehicles.'
        }
      }
    },
    { upsert: true, new: true }
  );

  // 3. Navigation Menus
  await NavigationMenu.findOneAndUpdate(
    { location: 'header' },
    {
      location: 'header',
      title: 'Primary Header Menu',
      items: [
        { label: 'Home', url: '/', order: 0, isEnabled: true, children: [] },
        {
          label: 'Vehicles',
          url: '/vehicles',
          order: 1,
          isEnabled: true,
          children: [
            { label: 'All Vehicles', url: '/vehicles', order: 0, isEnabled: true },
            { label: 'Electric Scooters', url: '/categories/electric-scooters', order: 1, isEnabled: true },
            { label: 'Electric Bikes', url: '/categories/electric-bikes', order: 2, isEnabled: true },
            { label: 'Electric Three-Wheelers', url: '/categories/electric-three-wheelers', order: 3, isEnabled: true },
            { label: 'Compare Models', url: '/compare', order: 4, isEnabled: true }
          ]
        },
        { label: 'Batteries & Accessories', url: '/batteries-accessories', order: 2, isEnabled: true, children: [] },
        { label: 'Technology', url: '/technology', order: 3, isEnabled: true, children: [] },
        { label: 'About Us', url: '/about', order: 4, isEnabled: true, children: [] },
        { label: 'Service & Support', url: '/service-support', order: 5, isEnabled: true, children: [] },
        { label: 'Contact', url: '/contact', order: 6, isEnabled: true, children: [] }
      ]
    },
    { upsert: true }
  );

  await NavigationMenu.findOneAndUpdate(
    { location: 'footer_quick' },
    {
      location: 'footer_quick',
      title: 'Footer Quick Links',
      items: [
        { label: 'All Vehicles', url: '/vehicles', order: 0, isEnabled: true },
        { label: 'Compare Models', url: '/compare', order: 1, isEnabled: true },
        { label: 'Batteries & Accessories', url: '/batteries-accessories', order: 2, isEnabled: true },
        { label: 'Showroom Gallery', url: '/gallery', order: 3, isEnabled: true },
        { label: 'Customer Stories', url: '/testimonials', order: 4, isEnabled: true },
        { label: 'EV Journal', url: '/blog', order: 5, isEnabled: true },
        { label: 'FAQs', url: '/faqs', order: 6, isEnabled: true }
      ]
    },
    { upsert: true }
  );

  await NavigationMenu.findOneAndUpdate(
    { location: 'footer_legal' },
    {
      location: 'footer_legal',
      title: 'Footer Legal Links',
      items: [
        { label: 'Privacy Policy', url: '/privacy-policy', order: 0, isEnabled: true },
        { label: 'Terms & Conditions', url: '/terms-and-conditions', order: 1, isEnabled: true },
        { label: 'Warranty Policy', url: '/warranty-policy', order: 2, isEnabled: true },
        { label: 'Delivery Policy', url: '/delivery-policy', order: 3, isEnabled: true }
      ]
    },
    { upsert: true }
  );

  // 4. Categories (skip re-creating if already populated)
  const existingCats = await Category.countDocuments();
  let cats = {};
  if (existingCats === 0) {
    const createdCats = await Category.insertMany([
      {
        name: 'Electric Scooters',
        slug: 'electric-scooters',
        description: 'Silent, agile urban electric scooters built for daily commutes with smart battery convenience.',
        image: { url: '/images/scooter-silver.svg', alt: 'Electric Scooters' },
        displayOrder: 1,
        isActive: true
      },
      {
        name: 'Electric Bikes',
        slug: 'electric-bikes',
        description: 'Sporty zero-emission electric motorcycles designed for longer city and highway stretches.',
        image: { url: '/images/cat-bike.svg', alt: 'Electric Bikes' },
        displayOrder: 2,
        isActive: true
      },
      {
        name: 'Electric Three-Wheelers',
        slug: 'electric-three-wheelers',
        description: 'Dependable passenger and utility electric three-wheelers built for low operating costs.',
        image: { url: '/images/cat-three-wheeler.svg', alt: 'Electric Three-Wheelers' },
        displayOrder: 3,
        isActive: true
      },
      {
        name: 'Batteries & Chargers',
        slug: 'batteries-chargers',
        description: 'Genuine LFP lithium-ion battery packs, smart BMS replacements, and home fast chargers.',
        image: { url: '/images/cat-battery.svg', alt: 'EV Batteries and Chargers' },
        displayOrder: 4,
        isActive: true
      },
      {
        name: 'EV Accessories',
        slug: 'ev-accessories',
        description: 'Helmets, floor mats, charging cables, guards, and genuine Balaji dealership accessories.',
        image: { url: '/images/cockpit.svg', alt: 'EV Accessories' },
        displayOrder: 5,
        showWhenEmpty: true,
        isActive: true
      }
    ]);
    createdCats.forEach((c) => { cats[c.slug] = c; });
  } else {
    const list = await Category.find();
    list.forEach((c) => { cats[c.slug] = c; });
  }

  // 5. Brands
  const existingBrands = await Brand.countDocuments();
  let brands = {};
  if (existingBrands === 0) {
    const createdBrands = await Brand.insertMany([
      {
        name: 'Balaji Mobility (Demo)',
        slug: 'balaji-mobility',
        description: 'Configure your verified dealership manufacturer brands in Admin > Brands.',
        isActive: true
      },
      {
        name: 'VoltEdge Series (Demo)',
        slug: 'voltedge-series',
        description: 'Sample demo brand placeholder for showcasing multi-brand filtering.',
        isActive: true
      }
    ]);
    createdBrands.forEach((b) => { brands[b.slug] = b; });
  } else {
    const list = await Brand.find();
    list.forEach((b) => { brands[b.slug] = b; });
  }

  // 6. Products & Dedicated Colour Variants
  const existingProducts = await Product.countDocuments();
  let productDocs = [];
  if (existingProducts === 0) {
    const nova = await Product.create({
      name: 'Demo Scooter Prime (Sample)',
      slug: 'demo-scooter-prime',
      sku: 'BEM-DEMO-001',
      brand: brands['balaji-mobility']?._id,
      category: cats['electric-scooters']?._id,
      productType: 'vehicle',
      shortDescription: 'Sample demo electric scooter showcasing colour variants, image switching, and spec layouts. Replace with verified inventory in Admin.',
      description: 'This is a clearly labeled demonstration listing so you can experience the Balaji EV Motors showroom layout, variant gallery switcher, comparison tool, and test ride booking flow. Update model name, verified specifications, pricing, and photos directly inside the Admin CMS.',
      highlights: [
        'Demo listing — replace with verified dealership data',
        'Dedicated colour variant galleries included',
        'Smart TFT digital cockpit preview',
        'Removable LFP battery configuration example'
      ],
      pricing: {
        regularPrice: 124999,
        offerPrice: 114999,
        startingPrice: 114999,
        priceLabel: 'Demo Price (Indicative)',
        exShowroomPrice: 114999,
        onRoadPrice: 122500,
        emiAmount: 3199
      },
      keySpecs: {
        maxSpeed: 75,
        rangeKm: 135,
        motorPower: 'Sample — Verify',
        batteryCapacity: 'Sample kWh',
        batteryType: 'LFP',
        chargingTime: 'Verify in Admin',
        brakeType: 'Disc / Drum',
        tyreType: 'Tubeless',
        weight: 'Verify',
        loadCapacity: 'Verify',
        warranty: 'Verify with Dealership'
      },
      specifications: [
        { label: 'Claimed Range (Demo)', value: '135', unit: 'km/charge', group: 'Performance' },
        { label: 'Top Speed (Demo)', value: '75', unit: 'km/h', group: 'Performance' },
        { label: 'Battery Chemistry', value: 'LFP (Sample)', unit: '', group: 'Battery' },
        { label: 'Charging Port', value: 'Standard Home Plug', unit: '', group: 'Battery' },
        { label: 'Braking System', value: 'Combined Braking', unit: '', group: 'Safety' },
        { label: 'Lighting', value: 'All-LED Lightbar', unit: '', group: 'Features' }
      ],
      batteryChargingInfo: 'All battery ratings, charging duration, and warranty terms must be verified against the actual vehicle datasheet before publishing live.',
      warrantyInfo: 'Configure manufacturer battery, motor, and vehicle warranty coverage directly from the Admin Product Editor.',
      images: [
        { url: '/images/scooter-silver.svg', alt: 'Demo Scooter Prime Silver', type: 'main', sortOrder: 0 },
        { url: '/images/cockpit.svg', alt: 'Demo Cockpit View', type: 'detail', sortOrder: 1 },
        { url: '/images/cat-charging.svg', alt: 'Smart Charging View', type: 'lifestyle', sortOrder: 2 },
        { url: '/images/scooter-rear.svg', alt: 'Rear Profile View', type: 'rear', sortOrder: 3 }
      ],
      featured: true,
      isNewArrival: true,
      isPopular: true,
      isDemoData: true,
      availability: 'in_stock',
      status: 'published',
      sortOrder: 1,
      seo: {
        title: 'Demo Scooter Prime | Balaji EV Motors',
        description: 'Sample electric scooter showcase page at Balaji EV Motors. Configure verified specifications inside the Admin Panel.'
      }
    });

    // Dedicated variant galleries (NO mixed colours!)
    const vSilver = await ProductVariant.create({
      product: nova._id,
      name: 'Lunar Silver',
      sku: 'BEM-DEMO-001-SLV',
      color: { name: 'Lunar Silver', hex: '#D0D6D3' },
      pricing: { regularPrice: 124999, offerPrice: 114999 },
      mainImage: { url: '/images/scooter-silver.svg', alt: 'Lunar Silver' },
      images: [
        { url: '/images/scooter-silver.svg', alt: 'Lunar Silver 3/4 View', sortOrder: 0 },
        { url: '/images/scooter-rear.svg', alt: 'Lunar Silver Rear View', sortOrder: 1 },
        { url: '/images/cockpit.svg', alt: 'Lunar Silver Cockpit', sortOrder: 2 }
      ],
      availability: 'in_stock',
      sortOrder: 0,
      status: 'active'
    });

    const vEmerald = await ProductVariant.create({
      product: nova._id,
      name: 'Forest Emerald',
      sku: 'BEM-DEMO-001-EMR',
      color: { name: 'Forest Emerald', hex: '#1B5E4B' },
      pricing: { regularPrice: 126999, offerPrice: 116999 },
      mainImage: { url: '/images/scooter-emerald.svg', alt: 'Forest Emerald' },
      images: [
        { url: '/images/scooter-emerald.svg', alt: 'Forest Emerald 3/4 View', sortOrder: 0 },
        { url: '/images/cat-charging.svg', alt: 'Forest Emerald Charging', sortOrder: 1 }
      ],
      availability: 'in_stock',
      sortOrder: 1,
      status: 'active'
    });

    const vObsidian = await ProductVariant.create({
      product: nova._id,
      name: 'Obsidian Red',
      sku: 'BEM-DEMO-001-OBS',
      color: { name: 'Obsidian Red', hex: '#1F2423' },
      pricing: { regularPrice: 127999, offerPrice: 117999 },
      mainImage: { url: '/images/scooter-obsidian.svg', alt: 'Obsidian Red' },
      images: [
        { url: '/images/scooter-obsidian.svg', alt: 'Obsidian Red Studio View', sortOrder: 0 },
        { url: '/images/cockpit.svg', alt: 'Obsidian Red Cockpit', sortOrder: 1 }
      ],
      availability: 'pre_order',
      sortOrder: 2,
      status: 'active'
    });

    const vPearl = await ProductVariant.create({
      product: nova._id,
      name: 'Pearl Ivory',
      sku: 'BEM-DEMO-001-PRL',
      color: { name: 'Pearl Ivory', hex: '#F3EEE3' },
      pricing: { regularPrice: 124999, offerPrice: 114999 },
      mainImage: { url: '/images/scooter-pearl.svg', alt: 'Pearl Ivory' },
      images: [
        { url: '/images/scooter-pearl.svg', alt: 'Pearl Ivory Studio View', sortOrder: 0 }
      ],
      availability: 'in_stock',
      sortOrder: 3,
      status: 'active'
    });

    nova.variants = [vSilver._id, vEmerald._id, vObsidian._id, vPearl._id];
    await nova.save();

    const cityLite = await Product.create({
      name: 'Demo City Commuter (Sample)',
      slug: 'demo-city-commuter',
      sku: 'BEM-DEMO-002',
      brand: brands['balaji-mobility']?._id,
      category: cats['electric-scooters']?._id,
      productType: 'vehicle',
      shortDescription: 'Lightweight everyday electric scooter template for urban errands and student commutes.',
      description: 'Sample product card demonstrating asymmetric grid presentation, variant swatch previews, and backend filtering. Edit or delete from Admin > Products.',
      pricing: { regularPrice: 92999, offerPrice: 86999, startingPrice: 86999, priceLabel: 'Demo Price (Indicative)' },
      keySpecs: { maxSpeed: 60, rangeKm: 95, motorPower: 'Sample', batteryCapacity: 'Sample', batteryType: 'LFP', chargingTime: 'Verify' },
      images: [
        { url: '/images/scooter-emerald.svg', alt: 'Demo City Commuter', type: 'main', sortOrder: 0 },
        { url: '/images/scooter-pearl.svg', alt: 'Ivory Angle', type: 'side', sortOrder: 1 }
      ],
      featured: true,
      isPopular: true,
      isDemoData: true,
      availability: 'in_stock',
      status: 'published',
      sortOrder: 2
    });
    const vl1 = await ProductVariant.create({
      product: cityLite._id,
      name: 'Forest Emerald',
      sku: 'BEM-DEMO-002-EMR',
      color: { name: 'Forest Emerald', hex: '#265E4E' },
      mainImage: { url: '/images/scooter-emerald.svg', alt: 'Emerald' },
      images: [{ url: '/images/scooter-emerald.svg', alt: 'Emerald View', sortOrder: 0 }],
      sortOrder: 0
    });
    const vl2 = await ProductVariant.create({
      product: cityLite._id,
      name: 'Nordic Blue',
      sku: 'BEM-DEMO-002-BLU',
      color: { name: 'Nordic Blue', hex: '#376187' },
      mainImage: { url: '/images/scooter-blue.svg', alt: 'Nordic Blue' },
      images: [{ url: '/images/scooter-blue.svg', alt: 'Blue View', sortOrder: 0 }],
      sortOrder: 1
    });
    cityLite.variants = [vl1._id, vl2._id];
    await cityLite.save();

    const sportS = await Product.create({
      name: 'Demo Street EV Bike (Sample)',
      slug: 'demo-street-ev-bike',
      sku: 'BEM-DEMO-003',
      brand: brands['voltedge-series']?._id,
      category: cats['electric-bikes']?._id,
      productType: 'vehicle',
      shortDescription: 'Sample electric motorcycle entry highlighting category filtering and comparison support.',
      description: 'Replace this demo motorcycle with your dealership’s verified electric bike models, technical sheets, and brochure PDFs.',
      pricing: { regularPrice: 164999, offerPrice: 154999, startingPrice: 154999, priceLabel: 'Demo Price (Indicative)' },
      keySpecs: { maxSpeed: 95, rangeKm: 160, motorPower: 'Sample', batteryCapacity: 'Sample', batteryType: 'NMC', chargingTime: 'Verify' },
      images: [{ url: '/images/cat-bike.svg', alt: 'Demo Street EV Bike', type: 'main', sortOrder: 0 }],
      featured: true,
      isNewArrival: true,
      isDemoData: true,
      availability: 'pre_order',
      status: 'published',
      sortOrder: 3
    });

    const threeWheeler = await Product.create({
      name: 'Demo E-Auto Passenger (Sample)',
      slug: 'demo-e-auto-passenger',
      sku: 'BEM-DEMO-004',
      brand: brands['balaji-mobility']?._id,
      category: cats['electric-three-wheelers']?._id,
      productType: 'vehicle',
      shortDescription: 'Electric three-wheeler demo entry for commercial and passenger mobility fleets.',
      description: 'Edit specifications, load capacity, warranty, and pricing directly in the Admin CMS before publishing live.',
      pricing: { regularPrice: 289000, offerPrice: null, startingPrice: 289000, priceLabel: 'Demo Price (Indicative)' },
      keySpecs: { maxSpeed: 45, rangeKm: 120, batteryType: 'LFP', loadCapacity: 'Verify' },
      images: [{ url: '/images/cat-three-wheeler.svg', alt: 'Demo E-Auto', type: 'main', sortOrder: 0 }],
      featured: false,
      isDemoData: true,
      availability: 'in_stock',
      status: 'published',
      sortOrder: 4
    });

    const batteryPack = await Product.create({
      name: 'Modular LFP Battery Pack (Sample)',
      slug: 'modular-lfp-battery-pack',
      sku: 'BEM-BAT-001',
      brand: brands['balaji-mobility']?._id,
      category: cats['batteries-chargers']?._id,
      productType: 'battery',
      shortDescription: 'Demo listing for removable EV lithium-ion battery packs and dealership battery guidance.',
      description: 'Replace with verified battery chemistry, voltage, Ah ratings, and compatible scooter models.',
      pricing: { regularPrice: 32000, startingPrice: 32000, priceLabel: 'Indicative Starting' },
      keySpecs: { batteryType: 'LFP', chargingTime: 'Verify', warranty: 'Verify' },
      images: [{ url: '/images/cat-battery.svg', alt: 'Modular LFP Battery Pack', type: 'main', sortOrder: 0 }],
      featured: false,
      isDemoData: true,
      availability: 'in_stock',
      status: 'published',
      sortOrder: 5
    });

    const fastCharger = await Product.create({
      name: 'Smart Home EV Charger (Sample)',
      slug: 'smart-home-ev-charger',
      sku: 'BEM-CHG-001',
      brand: brands['balaji-mobility']?._id,
      category: cats['batteries-chargers']?._id,
      productType: 'accessory',
      shortDescription: 'Sample home fast charger listing with smart cutoff and safety indicators.',
      description: 'Configure compatible connectors, output wattage, and installation guidance in Admin.',
      pricing: { regularPrice: 8500, startingPrice: 8500, priceLabel: 'Indicative Starting' },
      keySpecs: { chargingTime: 'Verify' },
      images: [{ url: '/images/cat-charging.svg', alt: 'Smart Home EV Charger', type: 'main', sortOrder: 0 }],
      featured: false,
      isDemoData: true,
      availability: 'in_stock',
      status: 'published',
      sortOrder: 6
    });

    productDocs = [nova, cityLite, sportS, threeWheeler, batteryPack, fastCharger];
  } else {
    productDocs = await Product.find().sort({ sortOrder: 1 });
  }

  // 7. Banners
  if ((await Banner.countDocuments()) === 0) {
    await Banner.insertMany([
      {
        title: 'Main Flagship Hero Banner',
        internalName: 'hero-main-flagship',
        placement: 'hero',
        eyebrow: 'BALAJI EV MOTORS · ELECTRIC MOBILITY',
        heading: 'Move Into A Smarter Tomorrow.',
        subtitle: 'Discover a smarter way to move with electric mobility designed for everyday life.',
        desktopImage: { url: '/images/hero-scooter.svg', alt: 'Balaji EV Motors Flagship Electric Scooter' },
        mobileImage: { url: '/images/scooter-silver.svg', alt: 'Balaji EV Scooter Mobile Hero' },
        productImage: { url: '/images/hero-scooter.svg', alt: 'Electric Scooter' },
        badges: [
          { label: 'Quiet Drive', value: 'Zero Emission', icon: 'leaf' },
          { label: 'Smart Access', value: 'Connected Tech', icon: 'shield' },
          { label: 'Everyday Care', value: 'Service Support', icon: 'wrench' },
          { label: 'Easy Charge', value: 'Home Charging', icon: 'zap' }
        ],
        buttonOneText: 'Explore Vehicles',
        buttonOneUrl: '/vehicles',
        buttonTwoText: 'Book A Test Ride',
        buttonTwoUrl: '/book-test-ride',
        textAlignment: 'left',
        backgroundColor: '#0B2924',
        overlayOpacity: 0.25,
        displayOrder: 0,
        status: 'published'
      },
      {
        title: 'Showroom Experience Banner',
        internalName: 'hero-showroom-slide',
        placement: 'hero',
        eyebrow: 'EXPERIENCE ELECTRIC IN PERSON',
        heading: 'Ride Silent. Ride Ahead.',
        subtitle: 'Visit our showroom for genuine product guidance, live comparisons, and a personalized test ride.',
        desktopImage: { url: '/images/showroom.svg', alt: 'Balaji EV Motors Showroom' },
        mobileImage: { url: '/images/showroom.svg', alt: 'Balaji EV Motors Showroom' },
        badges: [
          { label: 'Live Demo', value: 'Book Today', icon: 'calendar' },
          { label: 'Battery Help', value: 'Expert Advice', icon: 'battery' }
        ],
        buttonOneText: 'Book A Test Ride',
        buttonOneUrl: '/book-test-ride',
        buttonTwoText: 'Visit Showroom',
        buttonTwoUrl: '/contact',
        textAlignment: 'left',
        backgroundColor: '#0B2924',
        overlayOpacity: 0.48,
        displayOrder: 1,
        status: 'published'
      },
      {
        title: 'Promotional Test Ride Campaign',
        internalName: 'promo-test-ride',
        placement: 'promo',
        eyebrow: 'SHOWROOM CAMPAIGN',
        heading: 'Experience Electric Mobility Firsthand.',
        subtitle: 'Schedule a complimentary showroom test ride and speak with our EV advisors about range, charging, and service care.',
        desktopImage: { url: '/images/showroom.svg', alt: 'Experience Balaji EV Motors' },
        buttonOneText: 'Book Your Slot',
        buttonOneUrl: '/book-test-ride',
        buttonTwoText: 'Compare Models',
        buttonTwoUrl: '/compare',
        backgroundColor: '#0B2924',
        overlayOpacity: 0.45,
        displayOrder: 0,
        status: 'published'
      }
    ]);
  }

  // 8. Features (Technology + Why Choose Us)
  if ((await Feature.countDocuments()) === 0) {
    await Feature.insertMany([
      {
        group: 'technology',
        icon: 'battery',
        image: { url: '/images/cat-battery.svg', alt: 'Battery Tech' },
        heading: 'Advanced Battery Guidance',
        description: 'Clear comparisons across battery chemistries, capacity, and real-world charging care suited to your daily distance.',
        sortOrder: 1
      },
      {
        group: 'technology',
        icon: 'zap',
        image: { url: '/images/cat-charging.svg', alt: 'Smart Charging' },
        heading: 'Smart Home Charging',
        description: 'Convenient charging insights for home and workplace setups with safety cut-off and plug guidance.',
        sortOrder: 2
      },
      {
        group: 'technology',
        icon: 'gauge',
        image: { url: '/images/cockpit.svg', alt: 'Digital Cockpit' },
        heading: 'Efficient Electric Motors',
        description: 'Smooth instant torque, whisper-quiet rides, and responsive acceleration engineered for daily city traffic.',
        sortOrder: 3
      },
      {
        group: 'technology',
        icon: 'wrench',
        heading: 'Simple Maintenance',
        description: 'Fewer moving parts than petrol engines mean cleaner servicing schedules and dependable ownership.',
        sortOrder: 4
      },
      {
        group: 'why_choose_us',
        icon: 'compass',
        heading: 'Genuine Product Guidance',
        description: 'Honest recommendations tailored to your commute distance, budget, and charging access.',
        sortOrder: 1
      },
      {
        group: 'why_choose_us',
        icon: 'users',
        heading: 'Dedicated Customer Assistance',
        description: 'Friendly support from initial enquiry through registration guidance and delivery day.',
        sortOrder: 2
      },
      {
        group: 'why_choose_us',
        icon: 'calendar',
        heading: 'Easy Test Ride Availability',
        description: 'Book your preferred slot online and evaluate comfort, pickup, and balance in person.',
        sortOrder: 3
      },
      {
        group: 'why_choose_us',
        icon: 'wrench',
        heading: 'Service & Support Center',
        description: 'Routine checks, genuine accessories, and trained EV technicians ready when you need them.',
        sortOrder: 4
      },
      {
        group: 'why_choose_us',
        icon: 'battery-charging',
        heading: 'Battery Health Guidance',
        description: 'Practical charging habits and genuine battery replacement advice to maximize pack longevity.',
        sortOrder: 5
      },
      {
        group: 'why_choose_us',
        icon: 'shield-check',
        heading: 'After-Sales Assistance',
        description: 'Long-term relationship focused on keeping your electric ride smooth year after year.',
        sortOrder: 6
      }
    ]);
  }

  // 9. Homepage Sections (100% CMS-driven order & content!)
  if ((await HomepageSection.countDocuments()) === 0) {
    const featuredIds = productDocs.slice(0, 3).map((p) => p._id);
    await HomepageSection.insertMany([
      {
        key: 'hero',
        title: 'Hero Banner Slider',
        type: 'hero_banner',
        theme: 'dark',
        displayOrder: 0,
        isEnabled: true
      },
      {
        key: 'brand-story',
        title: 'Brand Story & Introduction',
        type: 'brand_story',
        eyebrow: 'DESIGNED TO FLOW',
        heading: 'Ride the city. Elevate every day.',
        subtitle: 'Balaji EV Motors connects everyday riders with clean, quiet, and thoughtfully supported electric mobility.',
        description: 'From choosing the right scooter or three-wheeler to understanding home charging and ongoing servicing, our showroom team keeps your transition to electric transparent and stress-free.',
        image: { url: '/images/showroom.svg', alt: 'Balaji EV Motors Showroom' },
        ctaText: 'About Balaji EV Motors',
        ctaUrl: '/about',
        theme: 'light',
        displayOrder: 1,
        isEnabled: true
      },
      {
        key: 'featured-vehicles',
        title: 'Featured Electric Lineup',
        type: 'featured_products',
        eyebrow: 'OUR MODELS',
        heading: 'Built for Every You.',
        subtitle: 'Explore demo showcase models below. Replace with verified dealership stock anytime in Admin > Products.',
        ctaText: 'Compare Models',
        ctaUrl: '/compare',
        productIds: featuredIds,
        productLimit: 3,
        theme: 'dark',
        displayOrder: 2,
        isEnabled: true
      },
      {
        key: 'categories',
        title: 'Vehicle Categories',
        type: 'category_grid',
        eyebrow: 'BROWSE BY CATEGORY',
        heading: 'One Showroom. Every Electric Journey.',
        subtitle: 'Discover electric scooters, bikes, three-wheelers, genuine batteries, and everyday accessories.',
        theme: 'light',
        displayOrder: 3,
        isEnabled: true
      },
      {
        key: 'showcase',
        title: 'Interactive Colour Showcase',
        type: 'product_showcase',
        eyebrow: 'SIGNATURE SPOTLIGHT',
        heading: 'Switch Colours. See Every Angle.',
        subtitle: 'Select a colour finish below to inspect the dedicated studio preview.',
        productIds: productDocs.length ? [productDocs[0]._id] : [],
        theme: 'light',
        displayOrder: 4,
        isEnabled: true
      },
      {
        key: 'technology',
        title: 'Technology & Features',
        type: 'feature_cards',
        eyebrow: 'POWERED BY INNOVATION',
        heading: 'Intelligence in every layer.',
        subtitle: 'From battery guidance to smart home charging and simple maintenance, every detail is engineered for confidence.',
        ctaText: 'Explore Technology',
        ctaUrl: '/technology',
        theme: 'dark',
        displayOrder: 5,
        isEnabled: true
      },
      {
        key: 'why-choose-us',
        title: 'Why Choose Balaji EV Motors',
        type: 'why_choose_us',
        eyebrow: 'THE BALAJI PROMISE',
        heading: 'Why Riders Choose Balaji EV Motors.',
        subtitle: 'A dealership built around honest guidance, dependable servicing, and long-term electric ownership support.',
        theme: 'light',
        displayOrder: 6,
        isEnabled: true
      },
      {
        key: 'promo-banner',
        title: 'Test Ride Campaign Banner',
        type: 'promo_banner',
        theme: 'dark',
        displayOrder: 7,
        isEnabled: true
      },
      {
        key: 'testimonials',
        title: 'Customer Testimonials',
        type: 'testimonials',
        eyebrow: 'RIDER VOICES',
        heading: 'Stories from our community.',
        subtitle: 'Sample placeholder reviews — replace with verified customer feedback inside Admin > Testimonials.',
        theme: 'light',
        displayOrder: 8,
        isEnabled: true
      },
      {
        key: 'gallery',
        title: 'Showroom Gallery',
        type: 'gallery',
        eyebrow: 'INSIDE THE SHOWROOM',
        heading: 'Visit the Space.',
        subtitle: 'A glimpse into our electric vehicle displays, charging zone, and modern studio experience.',
        ctaText: 'View Full Gallery',
        ctaUrl: '/gallery',
        theme: 'dark',
        displayOrder: 9,
        isEnabled: true
      },
      {
        key: 'faq',
        title: 'Frequently Asked Questions',
        type: 'faq',
        eyebrow: 'BEFORE YOU RIDE',
        heading: 'Everything you need to know before booking.',
        subtitle: 'Straightforward answers on charging, test rides, warranties, and servicing.',
        image: { url: '/images/scooter-pearl.svg', alt: 'Electric Scooter FAQ' },
        theme: 'light',
        displayOrder: 10,
        isEnabled: true
      },
      {
        key: 'contact-cta',
        title: 'Location & Contact Band',
        type: 'contact_cta',
        eyebrow: 'VISIT BALAJI EV MOTORS',
        heading: 'Ready to experience electric?',
        subtitle: 'Call us, message on WhatsApp, or book a showroom visit at a time that works for you.',
        theme: 'dark',
        displayOrder: 11,
        isEnabled: true
      }
    ]);
  }

  // 10. Testimonials (explicitly flagged demo data)
  if ((await Testimonial.countDocuments()) === 0) {
    await Testimonial.insertMany([
      {
        customerName: 'Sample Customer Review #1',
        location: 'Replace in Admin',
        review: 'Demo placeholder testimonial. Replace with verified customer feedback from actual Balaji EV Motors buyers inside Admin > Testimonials.',
        rating: 5,
        vehicleModel: 'Demo Scooter Prime',
        isDemoData: true,
        status: 'approved',
        displayOrder: 1
      },
      {
        customerName: 'Sample Customer Review #2',
        location: 'Replace in Admin',
        review: 'Demo placeholder highlighting test ride scheduling, showroom guidance, and battery charging walkthroughs.',
        rating: 5,
        vehicleModel: 'Demo City Commuter',
        isDemoData: true,
        status: 'approved',
        displayOrder: 2
      },
      {
        customerName: 'Sample Customer Review #3',
        location: 'Replace in Admin',
        review: 'Demo placeholder showcasing the responsive testimonial grid and star rating layout. Publish only real verified reviews.',
        rating: 5,
        vehicleModel: 'Demo E-Auto',
        isDemoData: true,
        status: 'approved',
        displayOrder: 3
      }
    ]);
  }

  // 11. Gallery
  if ((await Gallery.countDocuments()) === 0) {
    await Gallery.insertMany([
      { title: 'Balaji EV Showroom Facade', caption: 'Modern electric mobility experience center.', category: 'showroom', image: { url: '/images/showroom.svg', alt: 'Showroom Facade' }, sortOrder: 1 },
      { title: 'Flagship Silver Display', caption: 'Sculptural studio showcase plinth.', category: 'vehicle_displays', image: { url: '/images/scooter-silver.svg', alt: 'Silver Scooter Display' }, sortOrder: 2 },
      { title: 'Emerald Edition Spotlight', caption: 'Signature deep forest emerald finish.', category: 'vehicle_displays', image: { url: '/images/scooter-emerald.svg', alt: 'Emerald Scooter' }, sortOrder: 3 },
      { title: 'Smart Charging Corner', caption: 'Home charging walkthrough and demo unit.', category: 'events', image: { url: '/images/cat-charging.svg', alt: 'Charging Demo' }, sortOrder: 4 },
      { title: 'Digital Cockpit Close-up', caption: 'Clean rider telemetry and mode selection.', category: 'vehicle_displays', image: { url: '/images/cockpit.svg', alt: 'TFT Cockpit' }, sortOrder: 5 },
      { title: 'Modular LFP Battery Zone', caption: 'Removable battery guidance area.', category: 'showroom', image: { url: '/images/cat-battery.svg', alt: 'Battery Zone' }, sortOrder: 6 }
    ]);
  }

  // 12. FAQs
  if ((await FAQ.countDocuments()) === 0) {
    await FAQ.insertMany([
      { question: 'How can I book a test ride at Balaji EV Motors?', answer: 'Use the Book a Test Ride page to pick your preferred model, date, and time slot. Our showroom team will call to confirm your appointment.', category: 'Test Ride', sortOrder: 1 },
      { question: 'Can I charge an electric scooter at home?', answer: 'Yes, most electric scooters support standard home plug charging. During your showroom visit, we walk you through recommended socket safety and charging habits for each specific model.', category: 'Charging', sortOrder: 2 },
      { question: 'Are EMI and finance options available?', answer: 'Indicative EMI estimates are provided on our website for planning only. Exact finance availability, interest rates, and down payments depend on the approved finance provider and eligibility.', category: 'Pricing', sortOrder: 3 },
      { question: 'What servicing and battery support do you provide?', answer: 'Balaji EV Motors provides periodic maintenance guidance, genuine parts/accessories assistance, and battery health checks. Contact our Service & Support desk for scheduling.', category: 'Service', sortOrder: 4 },
      { question: 'Can I compare multiple electric vehicles before visiting?', answer: 'Yes! Visit the Compare Models page or click Compare on any vehicle card to evaluate up to three models side by side.', category: 'General', sortOrder: 5 }
    ]);
  }

  // 13. Blogs & Blog Categories
  if ((await Blog.countDocuments()) === 0) {
    const [bCat1, bCat2] = await BlogCategory.insertMany([
      { name: 'EV Buying Guides', slug: 'ev-buying-guides', description: 'Helpful tips for selecting your first electric vehicle.' },
      { name: 'Battery & Care', slug: 'battery-care', description: 'Practical advice for EV charging and maintenance.' }
    ]);
    await Blog.insertMany([
      {
        title: 'How to Choose the Right Electric Scooter for Your Daily Commute',
        slug: 'choose-right-electric-scooter-daily-commute',
        category: bCat1._id,
        excerpt: 'A straightforward checklist covering daily distance, home charging access, seating comfort, and service support.',
        content: 'Switching to electric mobility begins with understanding your everyday travel habits.\n\n1. Measure your typical round-trip distance and add a comfort buffer so you charge stress-free.\n\n2. Check whether you have convenient socket access at home, parking, or workplace.\n\n3. Always book an in-person test ride to evaluate seating posture, handlebar comfort, brake feel, and storage space.\n\n4. Ask about dealership after-sales support, warranty documentation, and battery care guidelines.',
        featuredImage: { url: '/images/scooter-emerald.svg', alt: 'Choosing an EV Scooter' },
        authorName: 'Balaji EV Editorial',
        readTime: '4 min read',
        tags: ['Buying Guide', 'Electric Scooters'],
        publishedAt: new Date(),
        status: 'published'
      },
      {
        title: 'Home Charging Basics: Safe Habits for Everyday Riders',
        slug: 'home-charging-basics-safe-habits',
        category: bCat2._id,
        excerpt: 'Simple charging routines that help protect your battery pack and keep your EV ready every morning.',
        content: 'Modern electric scooters are designed to plug cleanly into everyday routines.\n\nUse only the manufacturer-recommended charger, ensure proper earthing at the socket, and park in a dry ventilated area while charging.\n\nAllow the battery pack to cool briefly after a long ride before plugging in, and avoid exposing chargers directly to heavy rain or standing water.',
        featuredImage: { url: '/images/cat-charging.svg', alt: 'EV Home Charging' },
        authorName: 'Balaji EV Service Team',
        readTime: '3 min read',
        tags: ['Charging', 'Battery Care'],
        publishedAt: new Date(),
        status: 'published'
      },
      {
        title: 'EV Maintenance vs Petrol Vehicles: What Actually Changes?',
        slug: 'ev-maintenance-vs-petrol-vehicles',
        category: bCat2._id,
        excerpt: 'Understanding fewer moving parts, brake checks, tyre pressure, and scheduled inspection visits.',
        content: 'With no engine oil, spark plugs, or exhaust systems to service, electric vehicle upkeep is noticeably cleaner.\n\nRegular checks still matter: keep tyres at recommended pressure to optimize range, inspect brake pads and cables periodically, and bring your vehicle in for scheduled electrical and diagnostic inspections.',
        featuredImage: { url: '/images/cockpit.svg', alt: 'EV Maintenance' },
        authorName: 'Balaji EV Service Team',
        readTime: '4 min read',
        tags: ['Maintenance', 'Ownership'],
        publishedAt: new Date(),
        status: 'published'
      }
    ]);
  }

  // 14. Dynamic Website Pages
  const defaultPages = [
    {
      title: 'About Us',
      slug: 'about',
      eyebrow: 'OUR STORY',
      subtitle: 'Helping our community move toward cleaner, smarter, and more dependable everyday mobility.',
      heroImage: { url: '/images/showroom.svg', alt: 'Balaji EV Motors Showroom' },
      content: 'Balaji EV Motors is dedicated to making electric mobility approachable, transparent, and well-supported. Whether you are buying your first electric scooter, exploring commercial three-wheelers, or seeking battery guidance and servicing, our team focuses on honest advice over hype.\n\nEdit this page content directly from Admin > Website Pages anytime.',
      isSystemPage: true,
      status: 'published'
    },
    {
      title: 'Service & Support',
      slug: 'service-support',
      eyebrow: 'AFTER-SALES CARE',
      subtitle: 'Dependable servicing, genuine accessories, and battery health support from our EV specialists.',
      heroImage: { url: '/images/cat-charging.svg', alt: 'EV Service & Support' },
      content: 'Our service center assists customers with periodic EV inspections, brake and tyre checks, accessory installation, software/electrical diagnostics, and battery care guidance.\n\nSubmit an enquiry or call our showroom desk to schedule a service visit.',
      isSystemPage: true,
      status: 'published'
    },
    {
      title: 'Privacy Policy',
      slug: 'privacy-policy',
      eyebrow: 'LEGAL',
      subtitle: 'How Balaji EV Motors collects and uses enquiry and website information.',
      content: 'We collect contact details you voluntarily submit through enquiry, contact, and test ride booking forms solely to respond to your request and coordinate showroom services.\n\nUpdate this policy text to match your exact legal compliance requirements via Admin > Website Pages.',
      isSystemPage: true,
      status: 'published'
    },
    {
      title: 'Terms & Conditions',
      slug: 'terms-and-conditions',
      eyebrow: 'LEGAL',
      subtitle: 'Website usage terms, indicative pricing disclaimers, and booking guidelines.',
      content: 'All vehicle imagery, indicative prices, range figures, and EMI calculations published on this website are subject to verification and change without prior notice. Final specifications, availability, and on-road pricing are confirmed at the showroom.\n\nManage this document in Admin > Website Pages.',
      isSystemPage: true,
      status: 'published'
    },
    {
      title: 'Warranty Policy',
      slug: 'warranty-policy',
      eyebrow: 'OWNERSHIP',
      subtitle: 'General overview of EV battery, motor, and component warranty guidelines.',
      content: 'Warranty terms vary by manufacturer, vehicle category, and battery chemistry. Our advisors provide the official warranty booklet and coverage checklist during delivery.\n\nUpdate exact verified warranty details inside Admin > Website Pages.',
      isSystemPage: true,
      status: 'published'
    },
    {
      title: 'Delivery Policy',
      slug: 'delivery-policy',
      eyebrow: 'OWNERSHIP',
      subtitle: 'Showroom handover and documentation timelines.',
      content: 'Vehicle delivery timelines depend on stock availability, colour variant selection, and registration formalities where applicable. Confirm exact handover dates with our dealership team.\n\nUpdate this policy inside Admin > Website Pages.',
      isSystemPage: true,
      status: 'published'
    }
  ];

  for (const p of defaultPages) {
    await WebsitePage.findOneAndUpdate({ slug: p.slug }, { $setOnInsert: p }, { upsert: true });
  }

  // 15. Sample Enquiries & Bookings (only if empty)
  if ((await Enquiry.countDocuments()) === 0) {
    await Enquiry.insertMany([
      {
        enquiryId: 'ENQ-DEMO-1001',
        name: 'Sample Lead — Arjun K.',
        phone: '9800000001',
        email: 'sample1@example.com',
        city: 'Local City',
        productName: 'Demo Scooter Prime (Sample)',
        variantName: 'Forest Emerald',
        source: 'product_page',
        message: 'Sample enquiry entry to demonstrate the Admin Lead Management workflow.',
        status: 'new',
        history: [{ action: 'Sample enquiry seeded', byName: 'System' }]
      },
      {
        enquiryId: 'ENQ-DEMO-1002',
        name: 'Sample Lead — Meera P.',
        phone: '9800000002',
        city: 'Local City',
        productName: 'Demo E-Auto Passenger (Sample)',
        source: 'contact_form',
        message: 'Interested in showroom visit and battery warranty details.',
        status: 'contacted',
        history: [{ action: 'Sample enquiry seeded', byName: 'System' }]
      }
    ]);
  }

  if ((await TestRideBooking.countDocuments()) === 0) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    await TestRideBooking.create({
      bookingId: 'TRB-DEMO-2001',
      name: 'Sample Booking — Rohan V.',
      phone: '9800000003',
      city: 'Local City',
      productName: 'Demo Scooter Prime (Sample)',
      variantName: 'Lunar Silver',
      preferredDate: tomorrow,
      preferredTime: '11:00 AM',
      message: 'Sample booking seeded for Admin verification.',
      status: 'scheduled'
    });
  }

  console.log('Balaji EV Motors database seeded successfully!');
  console.log(`Admin Login: ${adminEmail} / ${process.env.SEED_ADMIN_PASSWORD || 'BalajiAdmin@2026'}`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
