// The showroom does not publish prices on the website (client decision, Dec 2026).
// Every public API response is stripped of price fields, so prices never reach a page,
// its source, structured data or llms.txt. Prices stay in the database and in Admin.
// Admin → Products → "Prices on website" publishes them again (WebsiteSetting.showPrices);
// SHOW_PRICES=true on the server forces them on.
const PRICE_KEYS = new Set([
  'pricing', 'exShowroomPrice', 'onRoadPrice', 'regularPrice', 'offerPrice', 'startingPrice', 'emiAmount', 'priceLabel'
]);

// Notes for the business (things to confirm with Tunwal) are for Admin only — never public.
const PRIVATE_KEYS = new Set(['pendingConfirmation']);

const forcedOn = () => String(process.env.SHOW_PRICES || '').toLowerCase() === 'true';

// The Admin switch, read from the database and kept for a short while so public pages
// don't query settings on every request. Saving settings updates it at once.
const TTL_MS = 30 * 1000;
let cached = { value: false, at: 0 };

function setPricesShown(value) {
  cached = { value: !!value, at: Date.now() };
}

async function loadPricesShown() {
  if (forcedOn()) return true;
  if (Date.now() - cached.at < TTL_MS) return cached.value;
  try {
    const { WebsiteSetting } = require('../models');
    const s = await WebsiteSetting.findOne({ key: 'global' }).select('showPrices').lean();
    setPricesShown(s?.showPrices);
  } catch {
    // keep the last known value (hidden by default) if the database is briefly unreachable
  }
  return cached.value;
}

// Last known value, for code that can't wait (call loadPricesShown first).
const pricesShown = () => forcedOn() || cached.value;

function strip(value, depth = 0, hidePrice = true) {
  if (depth > 40) return value;
  if (Array.isArray(value)) return value.map((v) => strip(v, depth + 1, hidePrice));
  if (!value || typeof value !== 'object' || value instanceof Date) return value;
  if (typeof value.toHexString === 'function') return value; // ObjectId
  if (value.constructor && value.constructor.name !== 'Object' && typeof value.toJSON === 'function') return strip(value.toJSON(), depth + 1, hidePrice);
  const out = {};
  for (const [k, v] of Object.entries(value)) {
    if (PRIVATE_KEYS.has(k) || (hidePrice && PRICE_KEYS.has(k))) continue;
    out[k] = strip(v, depth + 1, hidePrice);
  }
  return out;
}

async function hidePrices(req, res, next) {
  const hidePrice = !(await loadPricesShown());
  const json = res.json.bind(res);
  res.json = (body) => json(strip(body, 0, hidePrice));
  return next();
}

module.exports = { hidePrices, pricesShown, loadPricesShown, setPricesShown, stripPrices: strip };
