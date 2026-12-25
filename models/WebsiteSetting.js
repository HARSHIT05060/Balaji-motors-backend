const mongoose = require('mongoose');

const websiteSettingSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, default: 'global' },
    businessName: { type: String, default: 'Balaji EV Motors' },
    tagline: { type: String, default: 'Move Into A Smarter Tomorrow.' },
    logo: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' }
    },
    favicon: {
      url: { type: String, default: '' }
    },
    // Empty until the business gives real details; the site hides empty ones.
    contactEmail: { type: String, default: '' },
    contactPhone: { type: String, default: '' },
    alternatePhone: { type: String, default: '' },
    whatsappNumber: { type: String, default: '' },
    address: { type: String, default: 'Showroom address to be configured in Website Settings' },
    city: { type: String, default: '' },
    googleMapsEmbedUrl: { type: String, default: '' },
    googleMapsLink: { type: String, default: '' },
    // Show vehicle prices on the website. Off: prices stay in Admin only (client decision, Dec 2026).
    showPrices: { type: Boolean, default: false },
    workingHours: { type: String, default: 'Mon – Sat: 9:30 AM – 7:30 PM | Sun: 10:00 AM – 4:00 PM' },
    social: {
      instagram: { type: String, default: '' },
      facebook: { type: String, default: '' },
      youtube: { type: String, default: '' },
      linkedin: { type: String, default: '' }
    },
    seo: {
      siteTitle: { type: String, default: 'Balaji EV Motors | Electric Mobility Dealership' },
      defaultDescription: {
        type: String,
        default: 'Explore electric scooters, bikes, three-wheelers, batteries, accessories, and EV servicing at Balaji EV Motors.'
      },
      defaultOgImage: { type: String, default: '' },
      googleAnalyticsId: { type: String, default: '' },
      googleSearchConsoleCode: { type: String, default: '' }
    },
    header: {
      ctaText: { type: String, default: 'Book a Test Ride' },
      ctaUrl: { type: String, default: '/book-test-ride' },
      heroDisplayMode: { type: String, enum: ['slider', 'single'], default: 'slider' }
    },
    footer: {
      aboutText: {
        type: String,
        default: 'Balaji EV Motors is your trusted electric mobility dealership offering modern electric vehicles, genuine battery guidance, accessories, and dedicated service support.'
      },
      copyrightText: {
        type: String,
        default: '© 2026 Balaji EV Motors. All rights reserved.'
      }
    },
    emiDefaults: {
      enabled: { type: Boolean, default: true },
      interestRate: { type: Number, default: 9.5 },
      tenureMonths: { type: [Number], default: [12, 24, 36, 48] },
      defaultTenure: { type: Number, default: 36 },
      minDownPaymentPercent: { type: Number, default: 10 },
      disclaimer: {
        type: String,
        default: 'EMI calculations are indicative only. Actual interest rates, down payment, and finance approval depend on the finance provider.'
      }
    },
    whatsappConfig: {
      enabled: { type: Boolean, default: true },
      defaultMessage: {
        type: String,
        default: 'Hello Balaji EV Motors, I would like to enquire about your electric vehicles.'
      }
    },
    smtpConfig: {
      enabled: { type: Boolean, default: false },
      host: { type: String, default: '' },
      port: { type: Number, default: 587 },
      secure: { type: Boolean, default: false },
      user: { type: String, default: '' },
      pass: { type: String, default: '', select: false },
      from: { type: String, default: '' },
      notificationEmail: { type: String, default: '' }
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('WebsiteSetting', websiteSettingSchema);
