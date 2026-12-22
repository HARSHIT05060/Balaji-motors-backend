# Tunwal E-Motors catalogue — research record

Checked on **21 December 2026** against the manufacturer's own pages. This is the record behind the product data in `seeds/data/tunwal-catalogue.js`; after seeding, edit products in **Admin → Products** (items still to confirm appear at the top of each product's *Specifications* tab).

## Sources

| What | URL |
|---|---|
| Catalogue | https://www.tunwal.com/products |
| Model pages | https://www.tunwal.com/products/{slug} (one per model below) |
| Official videos | YouTube, *Tunwal E-Motors Limited* channel |
| E-ATV / mobility range (separate company) | https://eatv.tunwal.com/products |

Values were read from the structured product data each model page carries (the same data its specification table renders), not from search snippets.

## Current range — 9 models

All are non-RTO low-speed EVs: **25 km/h top speed, no driving licence or registration**, BLDC motor, 1-year comprehensive warranty, charge from a household socket.

| Model | Category | Builds — battery · claimed range · charge · ex-showroom | Volts | Brakes (F/R) | Wheels | Load |
|---|---|---|---|---|---|---|
| Mini Lithino | Scooter | 10″ LA 32 Ah · 50–55 km · 7–8 h · ₹45,990 / 12″ LA 32 Ah · ₹55,990 | 60V | Drum (10″) or disc (12″) / drum | 10″/12″ tubeless alloy | 150 kg |
| Alfa Lite | Scooter | LA 32 Ah · 60–70 km · 7–8 h · ₹51,990 | 60V | Disc / drum | 12″ | 150 kg |
| Alfa Pro | Scooter | 10″ LA 43 Ah · 60–70 km · ₹62,990 / 12″ LA 43 Ah · ₹65,990 | 60V | Drum or disc / drum | 10″/12″ | 150 kg |
| Lithino Pro | Scooter | LA 43 Ah · 60–70 km · 7–8 h · ₹70,990 / Li-ion 30 Ah · 90–100 km · 4–5 h · ₹70,990 | 60V | Disc / drum | 12″ | 150 kg |
| Storm XL | Scooter | LA 35 Ah · 60–70 km · 7–8 h · ₹73,990 | 72V | Disc / drum | 12″ | 150 kg |
| Roma N | Scooter | LA 35 Ah · 60–70 km · 7–8 h · ₹76,990 | 72V | Disc / drum | 12″ | 150 kg |
| Storm Advance 1 | Three-wheeler (1 seat, reverse) | LA 35 Ah / Li-ion 30 Ah · 50–60 km · ₹1,12,000 | 60V | Disc / drum | 10″ | 150 kg |
| Storm Advance 2 | Three-wheeler (2 seats, reverse) | LA 35 Ah / Li-ion 30 Ah · 50–60 km · ₹1,46,100 | 60V | Disc / drum | 10″ | 150 kg |
| E-Boat | Commercial (utility) | LA 43 Ah · 70–75 km · 7–8 h · ₹68,500 / Li-ion 30 Ah · 90–100 km · 4–5 h · ₹92,400 | 72V | Drum / drum | 10″ | 150–200 kg |

LA = lead-acid. Prices are Tunwal's ex-showroom prices, not on-road.

## Conflicts found — and how each was handled

| # | Conflict | Published as | Needs |
|---|---|---|---|
| 1 | **E-Boat** category: model record says low-speed scooter; catalogue lists it under "Commercial — built for business" | Commercial Vehicles | OK to confirm |
| 2 | **Mini Lithino** battery: catalogue card says "Lithium-ion & Lead-Acid"; model page lists lead-acid only | Lead-acid only | Confirm if Li-ion is sold |
| 3 | **Alfa Pro**: description claims "up to 100 km on lithium-ion"; only lead-acid builds are listed/priced | 100 km claim **not** published | Li-ion availability + price |
| 4 | **Lithino Pro**: same ₹70,990 for lead-acid and lithium-ion | Both shown at ₹70,990 | Confirm Li-ion price |
| 5 | **Storm Advance 1/2**: same price for both batteries | As listed | Confirm |
| 6 | **Storm Advance** range: 50–60 km (tunwal.com) vs 55–60 km (E-ATV site) | 50–60 km (model page) | — |
| 7 | **Storm XL**: capacities "32 / 35 Ah" listed, only 35 Ah priced | 35 Ah | Is 32 Ah sold? |

## Held back (not published)

- **Weight** — 180 kg (200 kg for Storm XL / Storm Advance) appears on nearly every model, including the compact Mini Lithino; looks like a site-wide default. Shown as "Not published by the manufacturer" until confirmed.
- **Colours** — every model lists the same four (Tunwal Red, Midnight Black, Silver, Pearl White), which don't match the photographed colours. No colour list is shown; confirm the colours you can supply and add them as colour variants in Admin.
- **Motor power** — not published for any model.
- **Brochures** — every brochure link on tunwal.com returns "not found". Upload PDFs in Admin when Tunwal supplies them; the Download button appears automatically.
- **EMI "from ₹1,622/month" and finance partner names** (Bajaj Finserv, MoneyView, Digit) — partnerships not confirmed for Balaji; the site uses its own EMI calculator with a disclaimer instead.
- **Tunwal company statistics** (10 lakh+ riders, 400+ dealers, 19 states) — manufacturer figures, not used as Balaji figures.

## Not included

- **Storm ZX** — no current model page (the URL returns the catalogue); the name survives only in the Storm Advance brochure filename.
- **"High-speed" category** — mentioned on the catalogue page (up to 85 km/h) but no high-speed model is listed.
- **E-ATV (OX CARGO ₹5.5 lakh, DL400DU-2WD-1.6 ₹3.5 lakh) and Smiley mobility products** — sold by a separate company, *Tunwal E Vehicle (India) Pvt Ltd*. Add only if Balaji is authorised for them.

## Images

Official Tunwal product photography, used as an authorised dealer, re-processed for this site (trimmed, resized, WebP) and self-hosted — no hotlinking. Per-file source URLs are in `seeds/data/tunwal-images.json`.

- frontend `public/assets/products/{slug}/` — studio cut-out (`-studio`) plus views and details per model (57 files)
- frontend `public/assets/lifestyle/` — 7 riding photographs; the scooters in these aren't identified by model on the source, so they are captioned generically

Not yet available: real **Balaji showroom, delivery and customer photographs**. Until they're uploaded (Admin → Gallery / Homepage sections), the showroom section stages the actual range rather than using a stock or generated "showroom" picture.

Re-generate images: `tools/tunwal-assets/assets.js` in the **frontend** repository (see the header of that file).
