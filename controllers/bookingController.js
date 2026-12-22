const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, AppError } = require('../utils/apiResponse');
const { TestRideBooking, Product, ProductVariant, WebsiteSetting } = require('../models');
const { parsePagination, buildPaginationMeta, escapeRegex } = require('../utils/queryBuilder');
const { generateRefCode } = require('../utils/slugify');
const { logActivity } = require('../utils/activityLogger');
const { sendEmail } = require('../utils/mailer');

const listBookings = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = {};
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ bookingId: rx }, { name: rx }, { phone: rx }, { city: rx }, { productName: rx }];
  }
  if (req.query.status) filter.status = req.query.status;

  const [items, total] = await Promise.all([
    TestRideBooking.find(filter)
      .populate('product', 'name slug')
      .populate('variant', 'name color')
      .populate('assignedTo', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    TestRideBooking.countDocuments(filter)
  ]);

  return sendSuccess(res, items, 'Test ride bookings retrieved', 200, buildPaginationMeta(total, page, limit));
});

const updateBooking = asyncHandler(async (req, res) => {
  const allowed = ['status', 'internalNotes', 'assignedTo', 'preferredDate', 'preferredTime'];
  const update = {};
  allowed.forEach((field) => {
    if (req.body[field] !== undefined) update[field] = req.body[field];
  });
  const booking = await TestRideBooking.findByIdAndUpdate(req.params.id, update, {
    new: true,
    runValidators: true
  }).populate('product', 'name slug');
  if (!booking) throw new AppError('Test ride booking not found', 404);

  await logActivity({
    req,
    action: 'UPDATE',
    module: 'TestRideBookings',
    targetId: booking._id,
    targetLabel: booking.bookingId,
    details: update.status ? `Status updated to ${update.status}` : 'Booking updated'
  });

  return sendSuccess(res, booking, 'Booking updated successfully');
});

const deleteBooking = asyncHandler(async (req, res) => {
  const booking = await TestRideBooking.findByIdAndDelete(req.params.id);
  if (!booking) throw new AppError('Booking not found', 404);
  await logActivity({ req, action: 'DELETE', module: 'TestRideBookings', targetId: booking._id, targetLabel: booking.bookingId });
  return sendSuccess(res, { id: booking._id }, 'Booking deleted');
});

const submitPublicBooking = asyncHandler(async (req, res) => {
  if (req.body.website || req.body.companyUrl) {
    return sendSuccess(res, { bookingId: 'IGNORED' }, 'Test ride request received.');
  }
  const { name, phone, email, city, product, productName, variant, variantName, preferredDate, preferredTime, message } = req.body;
  if (!name || !phone || !preferredDate || !preferredTime) {
    throw new AppError('Name, mobile number, preferred date, and preferred time are required', 400);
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

  const booking = await TestRideBooking.create({
    bookingId: generateRefCode('TRB'),
    name: String(name).trim().slice(0, 120),
    phone: cleanPhone,
    email: email ? String(email).trim().slice(0, 160) : '',
    city: city ? String(city).trim().slice(0, 100) : '',
    product: product || null,
    productName: resolvedProductName,
    variant: variant || null,
    variantName: resolvedVariantName,
    preferredDate: new Date(preferredDate),
    preferredTime: String(preferredTime).trim(),
    message: message ? String(message).trim().slice(0, 1500) : ''
  });

  const settings = await WebsiteSetting.findOne({ key: 'global' }).select('+smtpConfig.pass');
  if (settings?.smtpConfig?.notificationEmail || process.env.ADMIN_NOTIFICATION_EMAIL) {
    sendEmail(
      {
        to: settings?.smtpConfig?.notificationEmail || process.env.ADMIN_NOTIFICATION_EMAIL,
        subject: `New Test Ride Booking (${booking.bookingId}) - ${booking.name}`,
        html: `<p><strong>Booking ID:</strong> ${booking.bookingId}</p><p><strong>Customer:</strong> ${booking.name} (${booking.phone})</p><p><strong>Vehicle:</strong> ${booking.productName || 'Not specified'} ${booking.variantName ? `- ${booking.variantName}` : ''}</p><p><strong>Preferred Slot:</strong> ${preferredDate} at ${preferredTime}</p>`
      },
      settings?.smtpConfig?.enabled ? settings.smtpConfig : null
    );
  }

  return sendSuccess(res, { bookingId: booking.bookingId }, 'Your test ride has been requested! Our showroom team will confirm your slot shortly.', 201);
});

module.exports = { listBookings, updateBooking, deleteBooking, submitPublicBooking };
