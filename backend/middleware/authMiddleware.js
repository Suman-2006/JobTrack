const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { COOKIE_NAME } = require('../utils/generateToken');

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

const getAllowedOrigins = () => {
  const configured = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean);

  return new Set(configured);
};

/**
 * Lightweight CSRF check for cookie-authenticated state-changing requests.
 * Requires either a custom header (X-Requested-With) or a trusted Origin header.
 */
const passesCsrfCheck = (req) => {
  if (!STATE_CHANGING_METHODS.has(req.method)) {
    return true;
  }

  const requestedWith = (req.headers['x-requested-with'] || '').toLowerCase();
  if (requestedWith === 'jobtrack' || requestedWith === 'xmlhttprequest') {
    return true;
  }

  const origin = req.headers.origin;
  if (origin && getAllowedOrigins().has(origin.replace(/\/$/, ''))) {
    return true;
  }

  return false;
};

const extractToken = (req) => {
  if (req.cookies && req.cookies[COOKIE_NAME]) {
    return { token: req.cookies[COOKIE_NAME], authSource: 'cookie' };
  }
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer ')
  ) {
    return {
      token: req.headers.authorization.split(' ')[1],
      authSource: 'bearer',
    };
  }
  return { token: null, authSource: null };
};

/**
 * Protect API routes by verifying JWT from HttpOnly cookie (primary)
 * or Authorization Bearer header (for API testing tools like Postman).
 * Also verifies the account is active.
 */
const protect = async (req, res, next) => {
  try {
    const { token, authSource } = extractToken(req);

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in to continue.',
      });
    }

    if (authSource === 'cookie' && !passesCsrfCheck(req)) {
      return res.status(403).json({
        success: false,
        message: 'Request blocked by CSRF protection policy.',
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User account no longer exists. Please log in again.',
      });
    }

    if (user.accountStatus && user.accountStatus !== 'active') {
      return res.status(403).json({
        success: false,
        message: `Your account is ${user.accountStatus}. Please contact support or an administrator.`,
      });
    }

    req.user = user;
    return next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Your session has expired. Please log in again.',
      });
    }

    return res.status(401).json({
      success: false,
      message: 'Invalid authentication token. Please log in again.',
    });
  }
};

/**
 * Optional auth middleware for public endpoints (e.g., GET /api/jobs)
 * so logged-in users can see saved/applied flags without requiring login.
 */
const optionalAuth = async (req, _res, next) => {
  try {
    const { token } = extractToken(req);
    if (!token || !process.env.JWT_SECRET) {
      return next();
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    if (user && (!user.accountStatus || user.accountStatus === 'active')) {
      req.user = user;
    }
  } catch {
    // Silently ignore invalid tokens on optional public routes
  }
  return next();
};

/**
 * Restrict access to specific user roles. Always verified server-side.
 */
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to perform this action.',
      });
    }

    return next();
  };
};

module.exports = {
  protect,
  optionalAuth,
  authorizeRoles,
  getAllowedOrigins,
};
