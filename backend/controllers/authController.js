const crypto = require('crypto');
const User = require('../models/User');
const Company = require('../models/Company');
const {
  generateToken,
  setAuthCookie,
  clearAuthCookie,
} = require('../utils/generateToken');
const { sendEmail, isSmtpConfigured, getMissingSmtpKeys } = require('../utils/sendEmail');

const serializeUser = (user) => {
  if (!user) return null;
  if (typeof user.toJSON === 'function') return user.toJSON();
  return user;
};

/**
 * @desc    Register a new Job Seeker or Recruiter account (admin blocked)
 * @route   POST /api/auth/register
 * @access  Public
 */
const registerUser = async (req, res, next) => {
  try {
    const { name, email, password, role = 'jobseeker' } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    if (!['jobseeker', 'recruiter'].includes(role)) {
      return res.status(403).json({
        success: false,
        message: 'Admin accounts cannot be created through public registration.',
      });
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address already exists.',
      });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role,
      accountStatus: 'active',
    });

    const token = generateToken(user._id);
    setAuthCookie(res, token);

    return res.status(201).json({
      success: true,
      message: 'Account created successfully',
      data: {
        user: serializeUser(user),
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Authenticate user and issue HttpOnly JWT cookie
 * @route   POST /api/auth/login
 * @access  Public
 */
const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (user.accountStatus && user.accountStatus !== 'active') {
      return res.status(403).json({
        success: false,
        message: `Your account is ${user.accountStatus}. Please contact support or an administrator.`,
      });
    }

    const token = generateToken(user._id);
    setAuthCookie(res, token);

    let company = null;
    if (user.role === 'recruiter') {
      company = await Company.findOne({ recruiterId: user._id }).lean();
    }

    return res.status(200).json({
      success: true,
      message: 'Logged in successfully',
      data: {
        user: serializeUser(user),
        company,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Clear authentication cookie and log user out
 * @route   POST /api/auth/logout
 * @access  Public
 */
const logoutUser = (_req, res) => {
  clearAuthCookie(res);

  return res.status(200).json({
    success: true,
    message: 'Logged out successfully',
    data: {},
  });
};

/**
 * @desc    Get currently authenticated user (+ recruiter company if applicable)
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = async (req, res, next) => {
  try {
    let company = null;
    if (req.user.role === 'recruiter') {
      company = await Company.findOne({ recruiterId: req.user._id }).lean();
    }

    return res.status(200).json({
      success: true,
      message: 'Authenticated user retrieved',
      data: {
        user: serializeUser(req.user),
        company,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Request password reset link via SMTP (15-minute single-use token)
 * @route   POST /api/auth/forgot-password
 * @access  Public
 */
const forgotPassword = async (req, res, next) => {
  try {
    // Refuse honestly if SMTP is not configured (never fake success or log reset links)
    if (!isSmtpConfigured()) {
      const missing = getMissingSmtpKeys();
      return res.status(503).json({
        success: false,
        message: `Password reset email service is not configured. Missing in backend/.env: ${missing.join(', ')}.`,
      });
    }

    const normalizedEmail = req.body.email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail }).select(
      '+resetPasswordToken +resetPasswordExpire'
    );

    // Always return a neutral response for unknown emails to prevent account enumeration
    const neutralResponse = {
      success: true,
      message:
        'If an account exists with that email address, a password reset link has been sent. The link expires in 15 minutes.',
      data: {},
    };

    if (!user) {
      return res.status(200).json(neutralResponse);
    }

    const rawToken = user.createPasswordResetToken();
    await user.save({ validateBeforeSave: false });

    const frontendBase = (
      process.env.FRONTEND_URL ||
      process.env.CLIENT_URL ||
      'http://localhost:5173'
    )
      .split(',')[0]
      .trim()
      .replace(/\/$/, '');
    const resetUrl = `${frontendBase}/reset-password/${rawToken}`;

    try {
      await sendEmail({
        to: user.email,
        subject: 'JobTrack — Password Reset Request',
        text: `You requested a password reset for your JobTrack account.\n\nClick the link below to set a new password (expires in 15 minutes):\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`,
        html: `
          <div style="font-family: Inter, Arial, sans-serif; color: #111827; line-height: 1.5;">
            <h2 style="margin-bottom: 8px;">Reset your JobTrack password</h2>
            <p>We received a request to reset the password for your JobTrack account.</p>
            <p style="margin: 20px 0;">
              <a href="${resetUrl}" style="background:#8B5CF6;color:#ffffff;padding:10px 18px;border-radius:8px;text-decoration:none;display:inline-block;font-weight:600;">
                Reset Password
              </a>
            </p>
            <p style="font-size: 13px; color: #4B5563;">This link is single-use and expires in <strong>15 minutes</strong>.</p>
            <p style="font-size: 13px; color: #6B7280;">If the button doesn't work, copy and paste this link into your browser:<br />${resetUrl}</p>
            <p style="font-size: 12px; color: #9CA3AF;">If you did not request a password reset, you can safely ignore this email.</p>
          </div>
        `,
      });
    } catch (mailError) {
      // Clear token so no unusable token stays persisted when email delivery fails
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save({ validateBeforeSave: false });
      return next(mailError);
    }

    return res.status(200).json(neutralResponse);
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Validate a password reset token before displaying the reset form
 * @route   GET /api/auth/reset-password/:token
 * @access  Public
 */
const validateResetToken = async (req, res, next) => {
  try {
    const rawToken = String(req.params.token || '').trim();
    if (!rawToken) {
      return res.status(400).json({
        success: false,
        message: 'Reset token is required.',
      });
    }

    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');
    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { $gt: new Date() },
    }).select('_id');

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Password reset link is invalid or has expired.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Reset token is valid.',
      data: { valid: true },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Reset password using single-use token
 * @route   POST /api/auth/reset-password
 * @access  Public
 */
const resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { $gt: new Date() },
    }).select('+password +resetPasswordToken +resetPasswordExpire');

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Password reset link is invalid or has expired.',
      });
    }

    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Your password has been reset. You can now log in.',
      data: {},
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  registerUser,
  loginUser,
  logoutUser,
  getMe,
  forgotPassword,
  validateResetToken,
  resetPassword,
};
