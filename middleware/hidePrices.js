// The showroom does not publish prices on the website (client decision, Dec 2026).
// Every public API response is stripped of price fields, so prices never reach a page,
// its source, structured data or llms.txt. Prices stay in the database and in Admin.
// Set SHOW_PRICES=true to publish them again.
const PRICE_KEYS = new Set([
  'pricing', 'exShowroomPrice', 'onRoadPrice', 'regularPrice', 'offerPrice', 'startingPrice', 'emiAmount', 'priceLabel'
]);

// Notes for the business (things to confirm with Tunwal) are for Admin only — never public.
const PRIVATE_KEYS = new Set(['pendingConfirmation']);

const pricesShown = () => String(process.env.SHOW_PRICES || '').toLowerCase() === 'true';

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

function hidePrices(req, res, next) {
  const hidePrice = !pricesShown();
  const json = res.json.bind(res);
  res.json = (body) => json(strip(body, 0, hidePrice));
  return next();
}

module.exports = { hidePrices, pricesShown, stripPrices: strip };
