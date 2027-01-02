/**
 * Tunwal E-Motors catalogue as sold by Balaji EV Motors (official distributor of Tunwal E-Motors Limited for South Gujarat).
 *
 * SINGLE SOURCE for the vehicle range. Every figure below was read from the
 * manufacturer's own product pages on the date in VERIFIED_ON; nothing is
 * estimated. Where Tunwal's pages disagree with each other, or a figure looks
 * like a site-wide default rather than a model fact, it is NOT published: it is
 * listed in `pendingConfirmation` for the business to confirm, and shows in
 * Admin → Products.
 *
 * Apply with: node seeds/tunwal-catalogue.js   (safe to re-run; upserts by slug)
 * After that, the database (and Admin) is the place to edit products.
 */

const VERIFIED_ON = '2026-12-21';
const SITE = 'https://www.tunwal.com';

// Common to every model on Tunwal's product pages.
const COMMON = {
  motorType: 'BLDC hub motor',
  topSpeedKmph: 25,
  warranty: '1-year comprehensive manufacturer warranty',
  licence: 'Not required: low-speed EV (max 25 km/h), no driving licence or registration'
};

// Present on every product record with the same values. They don't match the
// photographed colours (e.g. Lithino Pro is shown in blue, E-Boat in yellow), so
// they are held back until confirmed.
const LISTED_COLOURS = 'Tunwal lists Tunwal Red, Midnight Black, Silver and Pearl White for every model; these do not match the photographed colours — confirm the colours you can supply.';
const weightNote = (kg) => `Tunwal lists ${kg} kg as weight for this model (the same figure appears across the range) — confirm kerb weight before publishing.`;
const NO_BROCHURE = 'Brochure: the brochure link on Tunwal\'s product page returns "not found" — upload the current PDF in Admin when Tunwal supplies it.';

const MODELS = [
  {
    slug: 'mini-lithino',
    name: 'Mini Lithino',
    category: 'electric-scooters',
    featured: false,
    sortOrder: 6,
    tagline: 'Small but mighty.',
    description:
      'A compact, light scooter for short city trips and busy streets. It is offered with 10-inch or 12-inch alloy wheels, the larger option adding a front disc brake.',
    segment: 'Non-RTO low-speed electric scooter',
    operatingVoltage: '60V',
    batteryOptions: 'Lead-acid',
    batteryCapacity: '32 Ah',
    brakes: 'Front drum (10″) or disc (12″) · rear drum',
    tyres: '10″ or 12″ tubeless, alloy wheels',
    loadCapacity: '150 kg',
    reverseGear: false,
    features: ['Remote lock key', 'Tubeless tyres with auto cut-off', 'Anti-theft alarm', 'IP65 water resistance'],
    configurations: [
      { name: '10-inch wheels', batteryType: 'Lead-acid', batteryCapacity: '32 Ah', rangeKm: '50–55', chargingTime: '7–8 h', exShowroomPrice: 45990 },
      { name: '12-inch wheels', batteryType: 'Lead-acid', batteryCapacity: '32 Ah', rangeKm: '50–55', chargingTime: '7–8 h', exShowroomPrice: 55990 }
    ],
    pendingConfirmation: [
      'Battery: Tunwal\'s catalogue card says "Lithium-ion & Lead-Acid" but the model page lists lead-acid only — published as lead-acid; confirm if a lithium-ion option is sold.',
      weightNote(180)
    ],
    videos: []
  },
  {
    slug: 'alfa-lite',
    name: 'Alfa Lite',
    category: 'electric-scooters',
    featured: true,
    sortOrder: 4,
    tagline: 'Incredible value for short commutes.',
    description:
      'A simple, efficient everyday scooter with 12-inch alloy wheels and a front disc brake, made for short daily trips at a low running cost.',
    segment: 'Non-RTO low-speed electric scooter',
    operatingVoltage: '60V',
    batteryOptions: 'Lead-acid',
    batteryCapacity: '32 Ah',
    brakes: 'Front disc · rear drum',
    tyres: '12″ tubeless, alloy wheels',
    loadCapacity: '150 kg',
    reverseGear: false,
    features: ['Remote lock key', 'Tubeless tyres with auto cut-off', 'Anti-theft alarm', 'IP65 water resistance'],
    configurations: [
      { name: 'Lead-acid 32 Ah', batteryType: 'Lead-acid', batteryCapacity: '32 Ah', rangeKm: '60–70', chargingTime: '7–8 h', exShowroomPrice: 51990 }
    ],
    pendingConfirmation: [weightNote(180), NO_BROCHURE],
    videos: []
  },
  {
    slug: 'alfa-pro',
    name: 'Alfa Pro',
    category: 'electric-scooters',
    featured: false,
    sortOrder: 3,
    tagline: 'Long range, everyday comfort.',
    description:
      'A comfortable daily commuter with a larger 43 Ah battery, USB charging and a remote lock key, offered with 10-inch or 12-inch alloy wheels.',
    segment: 'Non-RTO low-speed electric scooter',
    operatingVoltage: '60V',
    batteryOptions: 'Lead-acid or lithium-ion',
    batteryCapacity: '43 Ah (lead-acid)',
    brakes: 'Front drum (10″) or disc (12″) · rear drum',
    tyres: '10″ or 12″ tubeless, alloy wheels',
    loadCapacity: '150 kg',
    reverseGear: false,
    features: ['USB charging port', 'Remote lock key', 'Tubeless tyres with auto cut-off', 'IP65 water resistance'],
    configurations: [
      { name: '10-inch wheels', batteryType: 'Lead-acid', batteryCapacity: '43 Ah', rangeKm: '60–70', chargingTime: '7–8 h', exShowroomPrice: 62990 },
      { name: '12-inch wheels', batteryType: 'Lead-acid', batteryCapacity: '43 Ah', rangeKm: '60–70', chargingTime: '7–8 h', exShowroomPrice: 65990 }
    ],
    pendingConfirmation: [
      'Lithium-ion: Tunwal\'s description says "up to 100 km on a single lithium-ion charge", but only lead-acid builds are priced — the 100 km claim is not published; confirm lithium-ion availability and price.',
      weightNote(180),
      NO_BROCHURE
    ],
    videos: [{ title: 'Tunwal Alfa Pro', url: 'https://www.youtube.com/watch?v=7m_Dud0zx5Q' }]
  },
  {
    slug: 'lithino-pro',
    name: 'Lithino Pro',
    category: 'electric-scooters',
    featured: true,
    sortOrder: 1,
    tagline: 'Lightweight, efficient, city-ready.',
    description:
      'A minimalist 12-inch city scooter with a 43 Ah lead-acid battery that charges from a household socket.',
    segment: 'Non-RTO low-speed electric scooter',
    operatingVoltage: '60V',
    batteryOptions: 'Lead-acid or lithium-ion',
    batteryCapacity: '43 Ah lead-acid · 30 Ah lithium-ion',
    brakes: 'Front disc · rear drum',
    tyres: '12″ tubeless, alloy wheels',
    loadCapacity: '150 kg',
    reverseGear: false,
    features: ['USB charging port', 'Remote lock key', 'Tubeless tyres with auto cut-off', 'IP65 water resistance'],
    configurations: [
      { name: 'Lead-acid 43 Ah', batteryType: 'Lead-acid', batteryCapacity: '43 Ah', rangeKm: '60–70', chargingTime: '7–8 h', exShowroomPrice: 70990 },
      { name: 'Lithium-ion 30 Ah', batteryType: 'Lithium-ion', batteryCapacity: '30 Ah', rangeKm: '90–100', chargingTime: '4–5 h', exShowroomPrice: 70990 }
    ],
    pendingConfirmation: [
      'Price: Tunwal lists the same ₹70,990 for the lead-acid and lithium-ion builds — confirm the lithium-ion price.',
      weightNote(180),
      NO_BROCHURE
    ],
    videos: [
      { title: 'Tunwal Lithino Pro', url: 'https://www.youtube.com/watch?v=FakWkTEMZ6M' },
      { title: 'Tunwal Lithino Pro and Storm XL', url: 'https://www.youtube.com/watch?v=1l_Wz5j2-v8' }
    ]
  },
  {
    slug: 'storm-xl',
    name: 'Storm XL',
    category: 'electric-scooters',
    featured: true,
    sortOrder: 2,
    tagline: 'Robust build, dependable range.',
    description:
      'A sturdier, full-size scooter on a 72V system with 12-inch alloy wheels, a front disc brake and USB charging — built for comfort on daily runs.',
    segment: 'Non-RTO low-speed electric scooter',
    operatingVoltage: '72V',
    batteryOptions: 'Lead-acid',
    batteryCapacity: '35 Ah',
    brakes: 'Front disc · rear drum',
    tyres: '12″ tubeless, alloy wheels',
    loadCapacity: '150 kg',
    reverseGear: false,
    features: ['USB charging port', 'Tubeless tyres with auto cut-off', 'Anti-theft alarm', 'IP65 water resistance'],
    configurations: [
      { name: 'Lead-acid 35 Ah', batteryType: 'Lead-acid', batteryCapacity: '35 Ah', rangeKm: '60–70', chargingTime: '7–8 h', exShowroomPrice: 73990 }
    ],
    pendingConfirmation: [
      'Battery: Tunwal lists lead-acid capacities of 32 / 35 Ah but prices only the 35 Ah build — confirm whether 32 Ah is sold.',
      weightNote(200),
      NO_BROCHURE
    ],
    videos: [{ title: 'Tunwal Lithino Pro and Storm XL', url: 'https://www.youtube.com/watch?v=1l_Wz5j2-v8' }]
  },
  {
    slug: 'roma-n',
    name: 'Roma N',
    category: 'electric-scooters',
    featured: true,
    sortOrder: 5,
    tagline: 'Premium styling, dependable range.',
    description:
      'Retro-inspired styling on a 72V lead-acid drivetrain, with 12-inch alloy wheels, a front disc brake, USB charging and a remote lock key.',
    segment: 'Non-RTO low-speed electric scooter',
    operatingVoltage: '72V',
    batteryOptions: 'Lead-acid',
    batteryCapacity: '35 Ah',
    brakes: 'Front disc · rear drum',
    tyres: '12″ tubeless, alloy wheels',
    loadCapacity: '150 kg',
    reverseGear: false,
    features: ['USB charging port', 'Remote lock key', 'Tubeless tyres with auto cut-off', 'IP65 water resistance'],
    configurations: [
      { name: 'Lead-acid 35 Ah', batteryType: 'Lead-acid', batteryCapacity: '35 Ah', rangeKm: '60–70', chargingTime: '7–8 h', exShowroomPrice: 76990 }
    ],
    pendingConfirmation: [weightNote(180)],
    videos: []
  },
  {
    slug: 'storm-advance-1',
    name: 'Storm Advance 1',
    category: 'electric-three-wheelers',
    featured: false,
    sortOrder: 7,
    tagline: 'Independence and mobility, reimagined.',
    description:
      'A stable single-seat electric three-wheeler with easy, low-step boarding and a reverse gear — independent everyday mobility for senior and differently-abled riders.',
    segment: 'Non-RTO low-speed electric three-wheeler',
    operatingVoltage: '60V',
    batteryOptions: 'Lead-acid or lithium-ion',
    batteryCapacity: '35 Ah lead-acid · 30 Ah lithium-ion',
    brakes: 'Front disc · rear drum',
    tyres: '10″ tubeless, alloy wheels',
    loadCapacity: '150 kg',
    reverseGear: true,
    features: ['Reverse gear', 'USB charging port', 'Remote lock key', 'IP65 water resistance'],
    configurations: [
      { name: 'Lead-acid 35 Ah', batteryType: 'Lead-acid', batteryCapacity: '35 Ah', rangeKm: '50–60', chargingTime: '7–8 h', exShowroomPrice: 112000 },
      { name: 'Lithium-ion 30 Ah', batteryType: 'Lithium-ion', batteryCapacity: '30 Ah', rangeKm: '50–60', chargingTime: '4–5 h', exShowroomPrice: 112000 }
    ],
    pendingConfirmation: [
      'Price: the same ₹1,12,000 is listed for both battery builds — confirm.',
      'Range: tunwal.com lists 50–60 km; Tunwal\'s E-ATV site lists 55–60 km for Storm Advance — 50–60 km published.',
      weightNote(200),
      NO_BROCHURE
    ],
    videos: []
  },
  {
    slug: 'storm-advance-2',
    name: 'Storm Advance 2',
    category: 'electric-three-wheelers',
    featured: false,
    sortOrder: 8,
    tagline: 'Travel together — the two-up three-wheeler.',
    description:
      'The two-seat Storm Advance: a stable electric three-wheeler with a reverse gear and easy boarding, made for travelling with a companion.',
    segment: 'Non-RTO low-speed electric three-wheeler',
    operatingVoltage: '60V',
    batteryOptions: 'Lead-acid or lithium-ion',
    batteryCapacity: '35 Ah lead-acid · 30 Ah lithium-ion',
    brakes: 'Front disc · rear drum',
    tyres: '10″ tubeless, alloy wheels',
    loadCapacity: '150 kg',
    reverseGear: true,
    features: ['Reverse gear', 'Two-seat layout', 'USB charging port', 'Remote lock key', 'IP65 water resistance'],
    configurations: [
      { name: 'Lead-acid 35 Ah', batteryType: 'Lead-acid', batteryCapacity: '35 Ah', rangeKm: '50–60', chargingTime: '7–8 h', exShowroomPrice: 146100 },
      { name: 'Lithium-ion 30 Ah', batteryType: 'Lithium-ion', batteryCapacity: '30 Ah', rangeKm: '50–60', chargingTime: '4–5 h', exShowroomPrice: 146100 }
    ],
    pendingConfirmation: [
      'Price: the same ₹1,46,100 is listed for both battery builds — confirm.',
      'Range: tunwal.com lists 50–60 km; Tunwal\'s E-ATV site lists 55–60 km for Storm Advance — 50–60 km published.',
      weightNote(200)
    ],
    videos: []
  }
  // E-Boat (utility / commercial) was removed from the website at the client's request
  // (24 Dec 2026, "remove the Commercial Vehicles"). Its photos stay in
  // frontend/public/assets/products/e-boat/; the seed archives the product record.
];

const CATEGORIES = [
  {
    slug: 'electric-scooters',
    name: 'Electric Scooters',
    description: 'Low-speed Tunwal scooters for everyday commuting — no driving licence or registration needed.',
    image: '/assets/products/lithino-pro/lithino-pro-studio.webp',
    displayOrder: 1
  },
  {
    slug: 'electric-three-wheelers',
    name: 'Three-Wheelers',
    description: 'Stable, easy-to-board Tunwal three-wheelers with a reverse gear, for independent everyday mobility.',
    image: '/assets/products/storm-advance-1/storm-advance-1-studio.webp',
    displayOrder: 2
  }
  // 'commercial-vehicles' removed (client, 24 Dec 2026); the seed switches it off.
];

// Battery chemistries Balaji EV Motors sells. Tunwal also lists lithium-ion builds for some
// models; the showroom sells lead-acid only (client, 22 Dec 2026), so only these builds are
// published. Add 'Lithium-ion' here and re-run the seed to publish them again.
const SOLD_BATTERY_TYPES = ['Lead-acid'];

// Colour options shown as a picker on the product page (ProductVariant records). Only
// colours with a real photograph of that model in that colour are listed:
//  - Alfa Pro: red and blue (BikeDekho/ZigWheels colour pages list Red and Blue; the blue
//    photo is Tunwal's press image from BikeDekho, cut out; a blue Alfa Pro is also in the
//    showroom photos of 24 Dec 2026). Red uses the product's own photos.
//  - Roma N: maroon and white (both colours appear in Tunwal's own Roma N gallery).
// Other models are photographed in one colour only, so they get no picker until the
// business supplies photos of the other colours (Admin → Variants).
const COLOURS = {
  'alfa-pro': [
    { name: 'Red', hex: '#6A1418', images: [] },
    { name: 'Blue', hex: '#1E3A78', images: [{ url: '/assets/products/alfa-pro/alfa-pro-blue-three-quarter.webp', alt: 'Tunwal Alfa Pro in blue, three-quarter view' }] }
  ],
  'roma-n': [
    {
      name: 'Maroon', hex: '#7A1F2B',
      images: [
        { url: '/assets/products/roma-n/roma-n-studio.webp', alt: 'Tunwal Roma N in maroon' },
        { url: '/assets/products/roma-n/roma-n-three-quarter-front.webp', alt: 'Tunwal Roma N in maroon, three-quarter front view' }
      ]
    },
    {
      name: 'White', hex: '#F4F4F0',
      images: [
        { url: '/assets/products/roma-n/roma-n-three-quarter-white.webp', alt: 'Tunwal Roma N in white, three-quarter view' },
        { url: '/assets/products/roma-n/roma-n-front.webp', alt: 'Tunwal Roma N in white, front view' },
        { url: '/assets/products/roma-n/roma-n-headlight.webp', alt: 'Tunwal Roma N in white, headlight' }
      ]
    }
  ]
};

// Showroom: the client's Google Maps listing, "Gopal Enterprise" (full address given 2 Jan 2027).
// WhatsApp, email and opening hours still need confirming by the business.
const SHOWROOM = {
  address: 'B/440, GIDC Pandesara Rd, Gujarat Housing Board, Laxmi Nagar, Pandesara, Udhana, Surat, Gujarat 394221',
  city: 'Surat',
  region: 'South Gujarat',
  lat: 21.1473114,
  lng: 72.8339723,
  mapsUrl: 'https://www.google.com/maps/place/Gopal+Enterprise/@21.1473179,72.8340073,17z/data=!3m1!4b1!4m6!3m5!1s0x3be0519f3b08e0b1:0xd106751adefd1c0d!8m2!3d21.1473114!4d72.8339723!16s%2Fg%2F11qrcdln6f?hl=en',
  // showroom mobile numbers given by the client (25 Dec 2026)
  phone: '+91 99786 55591',
  alternatePhone: '+91 63513 64217'
};

// How Balaji describes itself (client, 24 Dec 2026: "Official distributor of Tunwal
// e motors of south Gujarat area only").
const DISTRIBUTOR_LINE = 'Official Distributor of Tunwal E-Motors Limited for South Gujarat';

module.exports = { VERIFIED_ON, SITE, COMMON, LISTED_COLOURS, MODELS, CATEGORIES, SOLD_BATTERY_TYPES, SHOWROOM, DISTRIBUTOR_LINE, COLOURS };
