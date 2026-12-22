const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendError, AppError } = require('../utils/apiResponse');
const { AdminUser } = require('../models');
const { getCookieName, signToken } = require('../middleware/auth');
const { logActivity } = require('../utils/activityLogger');

const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    throw new AppError('Email and password are required', 400);
  }

  const admin = await AdminUser.findOne({ email: String(email).toLowerCase().trim() }).select('+password');
  if (!admin || !admin.isActive) {
    return sendError(res, 'Invalid email or password', 401);
  }

  const isMatch = await admin.comparePassword(password);
  if (!isMatch) {
    return sendError(res, 'Invalid email or password', 401);
  }

  admin.lastLoginAt = new Date();
  await admin.save();

  const token = signToken(admin._id);
  res.cookie(getCookieName(), token, cookieOptions());

  await logActivity({
    req,
    admin,
    action: 'LOGIN',
    module: 'Auth',
    targetId: admin._id,
    targetLabel: admin.email
  });

  return sendSuccess(res, { user: admin.toSafeJSON(), token }, 'Logged in successfully');
});

const logout = asyncHandler(async (req, res) => {
  res.clearCookie(getCookieName(), {
    httpOnly: true,
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    secure: process.env.NODE_ENV === 'production'
  });
  if (req.admin) {
    await logActivity({
      req,
      action: 'LOGOUT',
      module: 'Auth',
      targetId: req.admin._id,
      targetLabel: req.admin.email
    });
  }
  return sendSuccess(res, null, 'Logged out successfully');
});

const me = asyncHandler(async (req, res) => {
  return sendSuccess(res, { user: req.admin.toSafeJSON() }, 'Session active');
});

module.exports = { login, logout, me };
