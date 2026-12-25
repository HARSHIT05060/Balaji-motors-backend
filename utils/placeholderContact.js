/**
 * Contact details that were typed as placeholders in the first build (and are still
 * in some databases). They look real on the site but reach nobody, so they are
 * cleared rather than shown. Real details go in Admin → Settings.
 */
const PLACEHOLDER_CONTACT_KEYS = ['contactPhone', 'whatsappNumber', 'contactEmail', 'workingHours'];

// Opening hours written before the business confirmed any.
const SEED_HOURS = 'Mon – Sat: 9:30 AM – 7:30 PM | Sun: 10:00 AM – 4:00 PM';

function isDummyNumber(v) {
  const d = String(v || '').replace(/\D/g, '');
  return !!d && (d.length < 10 || /9876543210|1234567890|0123456789/.test(d) || /(\d)\1{5,}/.test(d));
}

function isPlaceholderContact(key, value) {
  const v = String(value || '').trim();
  if (!v) return false;
  if (key === 'contactPhone' || key === 'whatsappNumber') return isDummyNumber(v);
  if (key === 'contactEmail') return /@(example\.(com|org)|balajievmotors\.com)$/i.test(v);
  if (key === 'workingHours') return v === SEED_HOURS;
  return false;
}

module.exports = { PLACEHOLDER_CONTACT_KEYS, isPlaceholderContact, isDummyNumber };
