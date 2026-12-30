const jwt = require('jsonwebtoken');

const COOKIE_NAME = 'jobtrack_token';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Sign a JWT containing the authenticated user's ID.
 */
const generateToken = (userId) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not configured');
  }

  return jwt.sign({ id: userId }, secret, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });
};

/**
 * Compute consistent cookie flags for setting and clearing the auth cookie.
 */
const getCookieOptions = () => {
  const isProduction = process.env.NODE_ENV === 'production';

  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    path: '/',
  };
};

/**
 * Attach the signed JWT to an HttpOnly cookie on the response.
 */
const setAuthCookie = (res, token) => {
  res.cookie(COOKIE_NAME, token, {
    ...getCookieOptions(),
    maxAge: SEVEN_DAYS_MS,
  });
};

/**
 * Clear the HttpOnly auth cookie on logout.
 */
const clearAuthCookie = (res) => {
  res.clearCookie(COOKIE_NAME, getCookieOptions());
};

module.exports = {
  COOKIE_NAME,
  generateToken,
  getCookieOptions,
  setAuthCookie,
  clearAuthCookie,
};
