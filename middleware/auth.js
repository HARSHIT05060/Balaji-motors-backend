const jwt = require('jsonwebtoken');
const { AdminUser } = require('../models');
const { sendError } = require('../utils/apiResponse');

const getCookieName = () => process.env.COOKIE_NAME || 'balaji_admin_token';

const signToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  });
};

const protectAdmin = async (req, res, next) => {
  try {
    let token = null;
    const cookieName = getCookieName();
    if (req.cookies && req.cookies[cookieName]) {
      token = req.cookies[cookieName];
    } else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return sendError(res, 'Authentication required. Please log in.', 401);
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const admin = await AdminUser.findById(decoded.id);
    if (!admin || !admin.isActive) {
      return sendError(res, 'Account is inactive or no longer exists.', 401);
    }

    req.admin = admin;
    return next();
  } catch (err) {
    return sendError(res, 'Invalid or expired session. Please log in again.', 401);
  }
};

const authorizeRoles = (...roles) => (req, res, next) => {
  if (!req.admin) {
    return sendError(res, 'Authentication required.', 401);
  }
  if (!roles.includes(req.admin.role)) {
    return sendError(res, 'You do not have permission to perform this action.', 403);
  }
  return next();
};

module.exports = { getCookieName, signToken, protectAdmin, authorizeRoles };
