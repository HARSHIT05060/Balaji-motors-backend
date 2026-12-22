const parsePagination = (query) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 20, 1), 100);
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

const buildPaginationMeta = (total, page, limit) => ({
  total,
  page,
  limit,
  totalPages: Math.max(Math.ceil(total / limit), 1),
  hasNext: page * limit < total,
  hasPrev: page > 1
});

const sanitizeObject = (obj) => {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(sanitizeObject);
  const clean = {};
  for (const key of Object.keys(obj)) {
    if (key.startsWith('$') || key.includes('__proto__') || key === 'constructor') {
      continue;
    }
    const val = obj[key];
    clean[key] = typeof val === 'object' ? sanitizeObject(val) : val;
  }
  return clean;
};

const escapeRegex = (str = '') => {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

module.exports = {
  parsePagination,
  buildPaginationMeta,
  sanitizeObject,
  escapeRegex
};
