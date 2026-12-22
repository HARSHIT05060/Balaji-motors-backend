const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, AppError } = require('../utils/apiResponse');
const { Enquiry, Product, ProductVariant, WebsiteSetting } = require('../models');
const { parsePagination, buildPaginationMeta, escapeRegex } = require('../utils/queryBuilder');
const { generateRefCode } = require('../utils/slugify');
const { logActivity } = require('../utils/activityLogger');
const { sendEmail } = require('../utils/mailer');

const listEnquiries = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = {};
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ enquiryId: rx }, { name: rx }, { phone: rx }, { email: rx }, { productName: rx }];
  }
  if (req.query.status) filter.status = req.query.status;
  if (req.query.source) filter.source = req.query.source;
  if (req.query.assignedTo) filter.assignedTo = req.query.assignedTo;

  const [items, total] = await Promise.all([
    Enquiry.find(filter)
      .populate('product', 'name slug')
      .populate('assignedTo', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Enquiry.countDocuments(filter)
  ]);

  return sendSuccess(res, items, 'Enquiries retrieved', 200, buildPaginationMeta(total, page, limit));
});

const getEnquiry = asyncHandler(async (req, res) => {
  const enquiry = await Enquiry.findById(req.params.id)
    .populate('product', 'name slug sku')
    .populate('variant', 'name color')
    .populate('assignedTo', 'name email role');
  if (!enquiry) throw new AppError('Enquiry not found', 404);
  return sendSuccess(res, enquiry, 'Enquiry retrieved');
});

const updateEnquiry = asyncHandler(async (req, res) => {
  const enquiry = await Enquiry.findById(req.params.id);
  if (!enquiry) throw new AppError('Enquiry not found', 404);

  const changes = [];
  if (req.body.status && req.body.status !== enquiry.status) {
    changes.push(`Status changed from ${enquiry.status} to ${req.body.status}`);
    enquiry.status = req.body.status;
  }
  if (req.body.assignedTo !== undefined) {
    enquiry.assignedTo = req.body.assignedTo || null;
    changes.push('Assignment updated');
  }
  if (req.body.followUpDate !== undefined) {
    enquiry.followUpDate = req.body.followUpDate || null;
    changes.push('Follow-up date updated');
  }
  if (req.body.note && String(req.body.note).trim()) {
    enquiry.notes.push({
      text: String(req.body.note).trim(),
      addedBy: req.admin._id,
      addedByName: req.admin.name
    });
    changes.push('Internal note added');
  }

  for (const ch of changes) {
    enquiry.history.push({ action: ch, byName: req.admin.name });
  }

  await enquiry.save();
  await enquiry.populate('assignedTo', 'name email role');

  await logActivity({
    req,
    action: 'UPDATE',
    module: 'Enquiries',
    targetId: enquiry._id,
    targetLabel: enquiry.enquiryId,
    details: changes.join('; ')
  });

  return sendSuccess(res, enquiry, 'Enquiry updated');
});

const deleteEnquiry = asyncHandler(async (req, res) => {
  const enquiry = await Enquiry.findByIdAndDelete(req.params.id);
  if (!enquiry) throw new AppError('Enquiry not found', 404);
  await logActivity({ req, action: 'DELETE', module: 'Enquiries', targetId: enquiry._id, targetLabel: enquiry.enquiryId });
  return sendSuccess(res, { id: enquiry._id }, 'Enquiry deleted');
});

const exportEnquiriesCsv = asyncHandler(async (req, res) => {
  const items = await Enquiry.find().sort({ createdAt: -1 }).limit(2000).lean();
  const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const headers = ['EnquiryID', 'Name', 'Phone', 'Email', 'City', 'Product', 'Variant', 'Source', 'Status', 'Message', 'Date'];
  const rows = items.map((e) => [
    e.enquiryId,
    e.name,
    e.phone,
    e.email,
    e.city,
    e.productName,
    e.variantName,
    e.source,
    e.status,
    e.message,
    new Date(e.createdAt).toISOString()
  ].map(escape).join(','));

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="balaji-ev-enquiries.csv"');
  return res.status(200).send([headers.join(','), ...rows].join('\n'));
});

const submitPublicEnquiry = asyncHandler(async (req, res) => {
  // Simple honeypot check
  if (req.body.website || req.body.companyUrl) {
    return sendSuccess(res, { enquiryId: 'IGNORED' }, 'Thank you for reaching out.');
  }

  const { name, phone, email, city, product, productName, variant, variantName, source, subject, message } = req.body;
  if (!name || !phone) {
    throw new AppError('Name and mobile number are required', 400);
  }
  const cleanPhone = String(phone).replace(/[^0-9+\-\s]/g, '').trim();
  if (cleanPhone.replace(/\D/g, '').length < 8) {
    throw new AppError('Please provide a valid mobile number', 400);
  }

  let resolvedProductName = productName || '';
  if (product) {
    const p = await Product.findById(product).select('name');
    if (p) resolvedProductName = p.name;
  }
  let resolvedVariantName = variantName || '';
  if (variant) {
    const v = await ProductVariant.findById(variant).select('name color');
    if (v) resolvedVariantName = v.name || v.color?.name || '';
  }

  const enquiry = await Enquiry.create({
    enquiryId: generateRefCode('ENQ'),
    name: String(name).trim().slice(0, 120),
    phone: cleanPhone,
    email: email ? String(email).trim().slice(0, 160) : '',
    city: city ? String(city).trim().slice(0, 100) : '',
    product: product || null,
    productName: resolvedProductName,
    variant: variant || null,
    variantName: resolvedVariantName,
    source: source || 'website_enquiry',
    subject: subject ? String(subject).trim().slice(0, 160) : '',
    message: message ? String(message).trim().slice(0, 2000) : '',
    history: [{ action: 'Enquiry submitted via website', byName: 'Customer' }]
  });

  // Optional SMTP notification
  const settings = await WebsiteSetting.findOne({ key: 'global' }).select('+smtpConfig.pass');
  if (settings?.smtpConfig?.notificationEmail || process.env.ADMIN_NOTIFICATION_EMAIL) {
    sendEmail(
      {
        to: settings?.smtpConfig?.notificationEmail || process.env.ADMIN_NOTIFICATION_EMAIL,
        subject: `New Enquiry (${enquiry.enquiryId}) - ${enquiry.name}`,
        html: `<p><strong>ID:</strong> ${enquiry.enquiryId}</p><p><strong>Name:</strong> ${enquiry.name}</p><p><strong>Phone:</strong> ${enquiry.phone}</p><p><strong>Product:</strong> ${enquiry.productName || 'General'}</p><p><strong>Message:</strong> ${enquiry.message || '-'}</p>`
      },
      settings?.smtpConfig?.enabled ? settings.smtpConfig : null
    );
  }

  return sendSuccess(res, { enquiryId: enquiry.enquiryId }, 'Thank you! Your enquiry has been received. Our team will contact you shortly.', 201);
});

module.exports = {
  listEnquiries,
  getEnquiry,
  updateEnquiry,
  deleteEnquiry,
  exportEnquiriesCsv,
  submitPublicEnquiry
};
