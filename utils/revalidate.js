// Tells the website to drop its cached pages after content changes in Admin, so visitors
// get fast cached pages and still see edits straight away. Needs the same
// REVALIDATE_SECRET in backend/.env and frontend/.env.local; without it the website just
// refreshes on its own every few minutes.
let timer = null;

const target = () => {
  const base = (process.env.REVALIDATE_URL || (process.env.FRONTEND_URL || '').split(',')[0] || '').trim().replace(/\/$/, '');
  return base ? `${base}/api/revalidate` : '';
};

// Several saves in a row (e.g. a product and its images) trigger one refresh.
function scheduleRevalidate() {
  const secret = process.env.REVALIDATE_SECRET;
  const url = target();
  if (!secret || !url) return;
  clearTimeout(timer);
  timer = setTimeout(() => {
    fetch(url, { method: 'POST', headers: { 'x-revalidate-secret': secret } })
      .then((r) => { if (!r.ok) console.warn(`Revalidate failed: ${r.status}`); })
      .catch((e) => console.warn(`Revalidate failed: ${e.message}`));
  }, 400);
}

// Lead handling and logins never change what visitors see.
const NOT_CONTENT = /^\/(enquiries|bookings|dealer-enquiries|auth)(\/|$)/;

// Express middleware: after any successful content change (POST/PUT/PATCH/DELETE), refresh the site.
function revalidateOnChange(req, res, next) {
  if (req.method !== 'GET' && req.method !== 'HEAD' && req.method !== 'OPTIONS' && !NOT_CONTENT.test(req.path)) {
    res.on('finish', () => { if (res.statusCode < 400) scheduleRevalidate(); });
  }
  next();
}

module.exports = { scheduleRevalidate, revalidateOnChange };
