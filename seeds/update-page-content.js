/**
 * Replaces the placeholder copy on system pages (About, Service, policies)
 * with complete, editable starter text. Policy text is general guidance:
 * no durations, percentages or figures are stated that the business has not
 * confirmed — review with your legal advisor before relying on it.
 *
 * Formatting understood by the site: "## Heading", "### Sub-heading",
 * "- bullet", blank line = new paragraph.
 *
 * Run: node seeds/update-page-content.js
 */
require('dotenv').config();
const mongoose = require('mongoose');
const WebsitePage = require('../models/WebsitePage');

const PAGES = {
  about: {
    eyebrow: 'Our story',
    subtitle: 'Helping our community move toward cleaner, smarter and more dependable everyday mobility.',
    content: `Balaji EV Motors is an authorised Tunwal E-Motors dealer, dedicated to making electric mobility approachable, transparent and well supported. Whether you are buying your first electric scooter, looking at a three-wheeler for independent mobility, or need a utility EV for work, our team focuses on honest advice over hype.

We bring electric vehicles, batteries, service and auto solutions under one roof, so the people who help you choose are the same people who look after you afterwards.`
  },
  'service-support': {
    eyebrow: 'After-sales care',
    subtitle: 'Dependable servicing, genuine accessories and battery health support from our EV specialists.',
    content: `Our service centre assists customers with periodic EV inspections, brake and tyre checks, accessory installation, electrical and software diagnostics, and battery care guidance.

Book a slot using the form below, or call the showroom desk. We explain any work and its cost before we start.`
  },
  'privacy-policy': {
    eyebrow: 'Legal',
    subtitle: 'How Balaji EV Motors collects, uses and protects the information you share with us.',
    content: `## Information we collect
When you use an enquiry, contact, service or test ride form, we collect the details you choose to give us, such as:
- Your name, mobile number, email address and city
- The vehicle, product or service you are interested in
- Your preferred date or time for a visit or test ride, and any message you write

We do not ask for payment card details on this website.

## How we use it
We use your information only to:
- Respond to your enquiry and arrange test rides, service visits or callbacks
- Share quotes, availability and offers you have asked about
- Keep a record of your request so our team can follow up properly

## Sharing your information
We do not sell your personal information. We may share the details needed with a finance provider, insurer or manufacturer only when you ask us to arrange finance, insurance, warranty support or a booking that requires it.

## Cookies and analytics
The website may use essential cookies and basic analytics to keep it working and understand which pages are useful. You can block cookies in your browser settings; some features may then not work as expected.

## How long we keep it
We keep enquiry records only as long as needed to handle your request and meet our legal and accounting obligations.

## Your choices
You can ask us to update or delete your details, or to stop contacting you, at any time by calling, emailing or visiting the showroom.

## Contact
For any privacy question, contact the showroom using the details on our Contact page.`
  },
  'terms-and-conditions': {
    eyebrow: 'Legal',
    subtitle: 'Website usage terms, indicative pricing disclaimers and booking guidelines.',
    content: `## About this website
This website is operated by Balaji EV Motors to share information about the vehicles, batteries, accessories and services available at our showroom. By using it, you agree to these terms.

## Prices and specifications
- Prices shown are indicative and may change without notice. Final ex-showroom and on-road prices are confirmed at the showroom.
- Range, speed, charging time and other figures are as published by the manufacturer or listed by us. Real-world results depend on riding style, load, terrain, weather and battery condition.
- Images may show optional accessories or colours that are not part of the standard model.
- EMI figures are illustrations only. Actual finance terms depend on the finance provider and your eligibility.

## Bookings and test rides
- Submitting a test ride or service request is a request, not a confirmed booking. Our team will contact you to confirm.
- A valid driving licence is required for test rides where the law requires one.
- We may reschedule a booking because of vehicle availability or weather, and will let you know.

## Orders and payments
A vehicle order is confirmed only after a signed booking form and payment receipt issued by the showroom. Terms printed on those documents apply to the purchase.

## Use of content
Text, images and logos on this website belong to Balaji EV Motors or the respective manufacturers and may not be reused without permission.

## Changes
We may update these terms from time to time. The version on this page applies from the date shown.`
  },
  'warranty-policy': {
    eyebrow: 'Ownership',
    subtitle: 'How warranty works on vehicles, batteries and components bought from Balaji EV Motors.',
    content: `## Who provides the warranty
Warranty on vehicles, motors, batteries and chargers is provided by the respective manufacturer. Coverage periods and conditions differ by brand, model and battery chemistry. Our advisors give you the official warranty booklet and walk you through it at delivery.

## What is usually covered
Manufacturer warranties typically cover defects in materials or workmanship of covered parts during the warranty period, subject to the manufacturer's terms.

## What is usually not covered
- Normal wear and tear parts such as tyres, brake pads, bulbs and cables
- Damage from accidents, misuse, flooding, or unauthorised modification
- Damage caused by using non-approved chargers or accessories
- Cosmetic wear and fading over time

## Keeping your warranty valid
- Follow the service schedule in your owner's manual
- Use the supplied or approved charger
- Have repairs and accessory fitting done by an authorised workshop
- Keep your invoice and service records

## Making a claim
Bring the vehicle, invoice and warranty booklet to our service centre. We inspect the issue, raise the claim with the manufacturer, and keep you informed until it is resolved.`
  },
  'delivery-policy': {
    eyebrow: 'Ownership',
    subtitle: 'What happens between booking your vehicle and riding it home.',
    content: `## Delivery timelines
Delivery dates depend on stock availability, the colour and variant you choose, and registration formalities where applicable. We confirm an expected handover date when you book, and update you if it changes.

## Documents you may need
- Proof of identity and address
- Passport-size photographs, where registration requires them
- Finance documents, if you are buying on EMI

## Registration and insurance
For models that need registration, we guide you through registration and insurance and tell you which charges apply before you pay.

## At handover
- We do a pre-delivery inspection and charge the vehicle
- You receive the invoice, warranty booklet, owner's manual and charger
- An advisor explains riding modes, charging and care, and answers your questions

## Home delivery
Where home delivery is offered, the timing and any charges are confirmed with you in advance.`
  }
};

(async () => {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  for (const [slug, data] of Object.entries(PAGES)) {
    const r = await WebsitePage.updateOne({ slug }, { $set: data });
    console.log(slug, r.matchedCount ? 'updated' : 'NOT FOUND');
  }
  await mongoose.disconnect();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
