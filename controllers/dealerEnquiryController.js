const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, AppError } = require('../utils/apiResponse');
const { DealerEnquiry, WebsiteSetting } = require('../models');
const { STATUSES, CATEGORIES, SHOWROOM } = require('../models/DealerEnquiry');
const { parsePagination, buildPaginationMeta, escapeRegex } = require('../utils/queryBuilder');
const { generateRefCode } = require('../utils/slugify');
const { logActivity } = require('../utils/activityLogger');
const { sendEmail } = require('../utils/mailer');

const STATUS_LABEL = {
  new: 'New',
  contacted: 'Contacted',
  under_discussion: 'Under Discussion',
  approved: 'Approved',
  rejected: 'Rejected',
  closed: 'Closed'
};
const CATEGORY_LABEL = {
  electric_scooters: 'Electric Scooters',
  three_wheelers: 'Three-Wheelers',
  commercial_vehicles: 'Commercial Vehicles',
  multiple: 'Multiple Categories'
};
const SHOWROOM_LABEL = { yes: 'Yes', no: 'No', planning: 'Planning to open one' };

const clean = (v, max) => (v === undefined || v === null ? '' : String(v).replace(/\s+/g, ' ').trim().slice(0, max));
const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// Indian mobile: 10 digits starting 6–9, optionally written with +91 / 91 / 0 in front.
const indianMobile = (v) => {
  const d = String(v || '').replace(/\D/g, '');
  const n = d.length === 12 && d.startsWith('91') ? d.slice(2) : d.length === 11 && d.startsWith('0') ? d.slice(1) : d;
  return /^[6-9]\d{9}$/.test(n) ? n : null;
};
const html = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Field-level validation so the form can show the message next to the right input.
function validate(body) {
  const errors = {};
  const v = {
    name: clean(body.name, 120),
    phone: indianMobile(body.phone),
    whatsapp: body.whatsapp ? indianMobile(body.whatsapp) : '',
    email: clean(body.email, 160).toLowerCase(),
    businessName: clean(body.businessName, 160),
    businessType: clean(body.businessType, 80),
    experience: clean(body.experience, 80),
    businessCategory: clean(body.businessCategory, 120),
    state: clean(body.state, 60),
    city: clean(body.city, 80),
    area: clean(body.area, 120),
    address: clean(body.address, 400),
    pincode: clean(body.pincode, 6),
    categories: [...new Set((Array.isArray(body.categories) ? body.categories : [body.categories]).filter((c) => CATEGORIES.includes(c)))],
    showroom: SHOWROOM.includes(body.showroom) ? body.showroom : '',
    spaceAvailable: clean(body.spaceAvailable, 120),
    investmentRange: clean(body.investmentRange, 60),
    preferredLocation: clean(body.preferredLocation, 160),
    message: String(body.message || '').trim().slice(0, 2000),
    consent: body.consent === true || body.consent === 'true'
  };
  if (v.name.length < 2) errors.name = 'Please enter your full name.';
  if (!v.phone) errors.phone = 'Please enter a valid 10-digit mobile number.';
  if (body.whatsapp && !v.whatsapp) errors.whatsapp = 'Please enter a valid 10-digit WhatsApp number.';
  if (!EMAIL_RX.test(v.email)) errors.email = 'Please enter a valid email address.';
  if (!v.state) errors.state = 'Please select your state.';
  if (!v.city) errors.city = 'Please enter your city.';
  if (v.pincode && !/^[1-9]\d{5}$/.test(v.pincode)) errors.pincode = 'PIN code must be 6 digits.';
  if (!v.categories.length) errors.categories = 'Choose at least one product category.';
  if (!v.showroom) errors.showroom = 'Please tell us whether you have a showroom.';
  if (!v.consent) errors.consent = 'Please agree so we can contact you about your application.';
  if (v.categories.includes('multiple') && v.categories.length > 1) v.categories = ['multiple'];
  return { v, errors };
}

const submitDealerEnquiry = asyncHandler(async (req, res) => {
  // honeypot: bots fill every field
  if (req.body.website || req.body.companyUrl) {
    return sendSuccess(res, { enquiryId: 'IGNORED' }, 'Thank you for your interest.');
  }

  const { v, errors } = validate(req.body || {});
  if (Object.keys(errors).length) {
    return res.status(422).json({ success: false, message: 'Please correct the highlighted fields.', errors });
  }

  // The same mobile within 10 minutes is a repeat click / resubmission: return the saved application.
  const recent = await DealerEnquiry.findOne({ phone: v.phone, createdAt: { $gte: new Date(Date.now() - 10 * 60 * 1000) } }).select('enquiryId');
  if (recent) {
    return sendSuccess(res, { enquiryId: recent.enquiryId, duplicate: true }, 'We already have your application. Our dealership team will contact you.');
  }

  const enquiry = await DealerEnquiry.create({
    ...v,
    enquiryId: generateRefCode('DLR'),
    consentAt: new Date(),
    history: [{ action: 'Application submitted via website', byName: 'Applicant' }]
  });

  const settings = await WebsiteSetting.findOne({ key: 'global' }).select('+smtpConfig.pass');
  const to = settings?.smtpConfig?.notificationEmail || process.env.ADMIN_NOTIFICATION_EMAIL;
  if (to) {
    const rows = [
      ['Application', enquiry.enquiryId],
      ['Name', enquiry.name],
      ['Mobile', enquiry.phone],
      ['Email', enquiry.email],
      ['Business', enquiry.businessName || '-'],
      ['Location', [enquiry.area, enquiry.city, enquiry.state].filter(Boolean).join(', ')],
      ['Categories', enquiry.categories.map((c) => CATEGORY_LABEL[c]).join(', ')],
      ['Showroom', SHOWROOM_LABEL[enquiry.showroom]],
      ['Investment', enquiry.investmentRange || '-'],
      ['Message', enquiry.message || '-']
    ];
    sendEmail(
      {
        to,
        subject: `New dealership application (${enquiry.enquiryId}) - ${enquiry.name}, ${enquiry.city}`,
        html: rows.map(([k, val]) => `<p><strong>${k}:</strong> ${html(val)}</p>`).join('')
      },
      settings?.smtpConfig?.enabled ? settings.smtpConfig : null
    );
  }

  return sendSuccess(
    res,
    { enquiryId: enquiry.enquiryId },
    'Thank you! Your dealership application has been received. Our team will review it and contact you.',
    201
  );
});

const buildFilter = (q) => {
  const filter = {};
  if (q.search) {
    const rx = new RegExp(escapeRegex(String(q.search).trim()), 'i');
    filter.$or = [{ enquiryId: rx }, { name: rx }, { phone: rx }, { whatsapp: rx }, { city: rx }, { businessName: rx }, { email: rx }];
  }
  if (q.status && STATUSES.includes(q.status)) filter.status = q.status;
  return filter;
};

const listDealerEnquiries = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = buildFilter(req.query);
  const [items, total, counts] = await Promise.all([
    DealerEnquiry.find(filter).select('-history').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    DealerEnquiry.countDocuments(filter),
    DealerEnquiry.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }])
  ]);
  const meta = { ...buildPaginationMeta(total, page, limit), counts: Object.fromEntries(counts.map((c) => [c._id, c.n])) };
  return sendSuccess(res, items, 'Dealer enquiries retrieved', 200, meta);
});

const getDealerEnquiry = asyncHandler(async (req, res) => {
  const item = await DealerEnquiry.findById(req.params.id);
  if (!item) throw new AppError('Dealer enquiry not found', 404);
  return sendSuccess(res, item, 'Dealer enquiry retrieved');
});

const updateDealerEnquiry = asyncHandler(async (req, res) => {
  const item = await DealerEnquiry.findById(req.params.id);
  if (!item) throw new AppError('Dealer enquiry not found', 404);

  const changes = [];
  if (req.body.status !== undefined) {
    if (!STATUSES.includes(req.body.status)) throw new AppError('Unknown status', 400);
    if (req.body.status !== item.status) {
      changes.push(`Status: ${STATUS_LABEL[item.status]} → ${STATUS_LABEL[req.body.status]}`);
      item.status = req.body.status;
    }
  }
  const note = String(req.body.note || '').trim();
  if (note) {
    item.notes.push({ text: note.slice(0, 2000), addedBy: req.admin._id, addedByName: req.admin.name });
    changes.push('Internal note added');
  }
  if (!changes.length) return sendSuccess(res, item, 'Nothing to update');

  changes.forEach((action) => item.history.push({ action, byName: req.admin.name }));
  await item.save();
  await logActivity({ req, action: 'UPDATE', module: 'DealerEnquiries', targetId: item._id, targetLabel: item.enquiryId, details: changes.join('; ') });
  return sendSuccess(res, item, 'Dealer enquiry updated');
});

const deleteDealerEnquiry = asyncHandler(async (req, res) => {
  const item = await DealerEnquiry.findByIdAndDelete(req.params.id);
  if (!item) throw new AppError('Dealer enquiry not found', 404);
  await logActivity({ req, action: 'DELETE', module: 'DealerEnquiries', targetId: item._id, targetLabel: item.enquiryId });
  return sendSuccess(res, { id: item._id }, 'Dealer enquiry deleted');
});

// CSV that opens cleanly in Excel (UTF-8 BOM, ₹ and Indian names intact). Respects the list's search/status filter.
const exportDealerEnquiriesCsv = asyncHandler(async (req, res) => {
  const items = await DealerEnquiry.find(buildFilter(req.query)).sort({ createdAt: -1 }).limit(5000).lean();
  const cell = (val) => {
    let s = String(val ?? '');
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // stop spreadsheet formula injection
    return `"${s.replace(/"/g, '""')}"`;
  };
  const headers = [
    'Application ID', 'Submitted', 'Status', 'Name', 'Mobile', 'WhatsApp', 'Email',
    'Business Name', 'Business Type', 'Experience', 'Current Business Category',
    'State', 'City', 'Area', 'Address', 'PIN Code',
    'Interested Categories', 'Owns Showroom', 'Space Available', 'Investment Capacity', 'Preferred Location',
    'Message', 'Internal Notes'
  ];
  const rows = items.map((e) => [
    e.enquiryId,
    new Date(e.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
    STATUS_LABEL[e.status] || e.status,
    e.name, e.phone, e.whatsapp, e.email,
    e.businessName, e.businessType, e.experience, e.businessCategory,
    e.state, e.city, e.area, e.address, e.pincode,
    (e.categories || []).map((c) => CATEGORY_LABEL[c] || c).join('; '),
    SHOWROOM_LABEL[e.showroom] || e.showroom,
    e.spaceAvailable, e.investmentRange, e.preferredLocation,
    e.message,
    (e.notes || []).map((n) => `${n.addedByName}: ${n.text}`).join(' | ')
  ].map(cell).join(','));

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="dealer-enquiries-${new Date().toISOString().slice(0, 10)}.csv"`);
  return res.status(200).send('\uFEFF' + [headers.map(cell).join(','), ...rows].join('\r\n'));
});

module.exports = {
  submitDealerEnquiry,
  listDealerEnquiries,
  getDealerEnquiry,
  updateDealerEnquiry,
  deleteDealerEnquiry,
  exportDealerEnquiriesCsv
};
