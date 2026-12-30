const { body, param, validationResult } = require('express-validator');
const {
  JOB_EMPLOYMENT_TYPES,
  WORK_MODES,
  EXPERIENCE_LEVELS,
  JOB_STATUSES,
} = require('../models/Job');
const { APPLICATION_STATUSES } = require('../models/Application');
const { COMPANY_SIZES } = require('../models/Company');
const { INTERVIEW_MODES, INTERVIEW_STATUSES } = require('../models/Interview');
const { ACCOUNT_STATUSES } = require('../models/User');

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formattedErrors = errors.array().map((err) => ({
      field: err.path,
      message: err.msg,
    }));
    return res.status(400).json({
      success: false,
      message: formattedErrors[0].message,
      errors: formattedErrors,
    });
  }
  return next();
};

const isValidOptionalUrl = (value) => {
  if (!value) return true;
  try {
    const normalized = /^https?:\/\//i.test(value) ? value : `https://${value}`;
    const parsed = new URL(normalized);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const registerValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Full name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Full name must be between 2 and 100 characters'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email address is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long')
    .matches(/[A-Za-z]/)
    .withMessage('Password must contain at least one letter')
    .matches(/\d/)
    .withMessage('Password must contain at least one number'),
  body('confirmPassword')
    .optional()
    .custom((value, { req }) => {
      if (value !== req.body.password) {
        throw new Error('Passwords do not match');
      }
      return true;
    }),
  // Explicitly disallow 'admin' registration through the public endpoint
  body('role')
    .optional()
    .isIn(['jobseeker', 'recruiter'])
    .withMessage('Account type must be either jobseeker or recruiter'),
  handleValidationErrors,
];

const loginValidator = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email address is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
  handleValidationErrors,
];

const forgotPasswordValidator = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email address is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  handleValidationErrors,
];

const resetPasswordValidator = [
  body('token').trim().notEmpty().withMessage('Reset token is required'),
  body('password')
    .notEmpty()
    .withMessage('New password is required')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long')
    .matches(/[A-Za-z]/)
    .withMessage('Password must contain at least one letter')
    .matches(/\d/)
    .withMessage('Password must contain at least one number'),
  body('confirmPassword')
    .optional()
    .custom((value, { req }) => {
      if (value !== req.body.password) {
        throw new Error('Passwords do not match');
      }
      return true;
    }),
  handleValidationErrors,
];

const updateProfileValidator = [
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Full name cannot be empty')
    .isLength({ min: 2, max: 100 })
    .withMessage('Full name must be between 2 and 100 characters'),
  body('phone').optional().trim().isLength({ max: 30 }).withMessage('Phone cannot exceed 30 characters'),
  body('location').optional().trim().isLength({ max: 120 }).withMessage('Location cannot exceed 120 characters'),
  body('headline').optional().trim().isLength({ max: 180 }).withMessage('Headline cannot exceed 180 characters'),
  body('careerObjective').optional().trim().isLength({ max: 2000 }).withMessage('Career objective cannot exceed 2000 characters'),
  body('linkedinUrl').optional({ values: 'falsy' }).trim().custom(isValidOptionalUrl).withMessage('Invalid LinkedIn URL'),
  body('githubUrl').optional({ values: 'falsy' }).trim().custom(isValidOptionalUrl).withMessage('Invalid GitHub URL'),
  body('skills').optional().isArray().withMessage('Skills must be an array'),
  body('certifications').optional().isArray().withMessage('Certifications must be an array'),
  body('education').optional().isArray().withMessage('Education must be an array'),
  body('experience').optional().isArray().withMessage('Experience must be an array'),
  handleValidationErrors,
];

const changePasswordValidator = [
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('newPassword')
    .notEmpty()
    .withMessage('New password is required')
    .isLength({ min: 8 })
    .withMessage('New password must be at least 8 characters long')
    .matches(/[A-Za-z]/)
    .withMessage('New password must contain at least one letter')
    .matches(/\d/)
    .withMessage('New password must contain at least one number')
    .custom((value, { req }) => {
      if (value === req.body.currentPassword) {
        throw new Error('New password must be different from current password');
      }
      return true;
    }),
  body('confirmPassword')
    .optional()
    .custom((value, { req }) => {
      if (value !== req.body.newPassword) {
        throw new Error('New passwords do not match');
      }
      return true;
    }),
  handleValidationErrors,
];

const companyValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Company name is required')
    .isLength({ min: 2, max: 140 })
    .withMessage('Company name must be between 2 and 140 characters'),
  body('website').optional({ values: 'falsy' }).trim().custom(isValidOptionalUrl).withMessage('Invalid company website URL'),
  body('contactEmail').optional({ values: 'falsy' }).trim().isEmail().withMessage('Invalid contact email'),
  body('companySize').optional({ values: 'falsy' }).isIn(COMPANY_SIZES).withMessage('Invalid company size'),
  body('description').optional().trim().isLength({ max: 3000 }).withMessage('Description cannot exceed 3000 characters'),
  handleValidationErrors,
];

const jobCreateValidator = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Job title is required')
    .isLength({ min: 2, max: 140 })
    .withMessage('Job title must be between 2 and 140 characters'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Job description is required')
    .isLength({ max: 8000 })
    .withMessage('Job description cannot exceed 8000 characters'),
  body('location')
    .trim()
    .notEmpty()
    .withMessage('Job location is required')
    .isLength({ max: 140 })
    .withMessage('Location cannot exceed 140 characters'),
  body('employmentType').optional().isIn(JOB_EMPLOYMENT_TYPES).withMessage('Invalid employment type'),
  body('workMode').optional().isIn(WORK_MODES).withMessage('Invalid work mode'),
  body('experienceLevel').optional().isIn(EXPERIENCE_LEVELS).withMessage('Invalid experience level'),
  body('status').optional().isIn(JOB_STATUSES).withMessage('Invalid job status'),
  body('vacancies').optional().isInt({ min: 1, max: 1000 }).withMessage('Vacancies must be between 1 and 1000'),
  body('salaryMin').optional({ values: 'null' }).custom((v) => v === '' || v === null || Number(v) >= 0).withMessage('Minimum salary must be positive'),
  body('salaryMax').optional({ values: 'null' }).custom((v) => v === '' || v === null || Number(v) >= 0).withMessage('Maximum salary must be positive'),
  body('deadline').optional({ values: 'null' }).custom((v) => v === '' || v === null || !Number.isNaN(Date.parse(v))).withMessage('Invalid deadline date'),
  handleValidationErrors,
];

const jobUpdateValidator = [
  body('title').optional().trim().notEmpty().withMessage('Job title cannot be empty').isLength({ max: 140 }),
  body('description').optional().trim().notEmpty().withMessage('Job description cannot be empty').isLength({ max: 8000 }),
  body('location').optional().trim().notEmpty().withMessage('Location cannot be empty').isLength({ max: 140 }),
  body('employmentType').optional().isIn(JOB_EMPLOYMENT_TYPES).withMessage('Invalid employment type'),
  body('workMode').optional().isIn(WORK_MODES).withMessage('Invalid work mode'),
  body('experienceLevel').optional().isIn(EXPERIENCE_LEVELS).withMessage('Invalid experience level'),
  body('status').optional().isIn(JOB_STATUSES).withMessage('Invalid job status'),
  body('vacancies').optional().isInt({ min: 1, max: 1000 }).withMessage('Vacancies must be between 1 and 1000'),
  body('deadline').optional({ values: 'null' }).custom((v) => v === '' || v === null || !Number.isNaN(Date.parse(v))).withMessage('Invalid deadline date'),
  handleValidationErrors,
];

const applyJobValidator = [
  body('jobId').isMongoId().withMessage('Invalid job ID'),
  body('applicantName').trim().notEmpty().withMessage('Applicant name is required').isLength({ max: 120 }),
  body('applicantEmail').trim().notEmpty().withMessage('Applicant email is required').isEmail().withMessage('Valid email is required'),
  body('applicantPhone').optional().trim().isLength({ max: 30 }),
  body('resumeId').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid resume ID'),
  body('coverLetter').optional().trim().isLength({ max: 4000 }).withMessage('Cover letter cannot exceed 4000 characters'),
  body('answers').optional().isArray().withMessage('Answers must be an array'),
  handleValidationErrors,
];

const applicationStatusValidator = [
  body('status').isIn(APPLICATION_STATUSES).withMessage('Invalid application status'),
  body('recruiterFeedback').optional().trim().isLength({ max: 2000 }),
  body('recruiterNotes').optional().trim().isLength({ max: 3000 }),
  body('note').optional().trim().isLength({ max: 1000 }),
  handleValidationErrors,
];

const interviewCreateValidator = [
  body('applicationId').isMongoId().withMessage('Invalid application ID'),
  body('scheduledAt').notEmpty().withMessage('Interview date and time are required').isISO8601().withMessage('Invalid interview date/time'),
  body('durationMinutes').optional().isInt({ min: 10, max: 480 }).withMessage('Duration must be between 10 and 480 minutes'),
  body('mode').isIn(INTERVIEW_MODES).withMessage('Interview mode must be Online or Offline'),
  body('locationOrLink').trim().notEmpty().withMessage('Meeting link or interview location is required').isLength({ max: 500 }),
  body('round').optional().trim().isLength({ max: 120 }),
  body('instructions').optional().trim().isLength({ max: 2000 }),
  body('message').optional().trim().isLength({ max: 1500 }),
  handleValidationErrors,
];

const interviewUpdateValidator = [
  body('scheduledAt').optional().isISO8601().withMessage('Invalid interview date/time'),
  body('durationMinutes').optional().isInt({ min: 10, max: 480 }),
  body('mode').optional().isIn(INTERVIEW_MODES),
  body('locationOrLink').optional().trim().notEmpty().isLength({ max: 500 }),
  body('round').optional().trim().isLength({ max: 120 }),
  body('instructions').optional().trim().isLength({ max: 2000 }),
  body('message').optional().trim().isLength({ max: 1500 }),
  body('status').optional().isIn(INTERVIEW_STATUSES),
  body('feedback').optional().trim().isLength({ max: 2000 }),
  handleValidationErrors,
];

const adminUserStatusValidator = [
  body('accountStatus').isIn(ACCOUNT_STATUSES).withMessage('Invalid account status'),
  handleValidationErrors,
];

const adminApprovalValidator = [
  body('approvalStatus').isIn(['approved', 'rejected', 'pending']).withMessage('Invalid approval status'),
  body('rejectionReason').optional().trim().isLength({ max: 500 }),
  handleValidationErrors,
];

const objectIdValidator = (paramName = 'id') => [
  param(paramName).isMongoId().withMessage(`Invalid ${paramName} format`),
  handleValidationErrors,
];

module.exports = {
  handleValidationErrors,
  registerValidator,
  loginValidator,
  forgotPasswordValidator,
  resetPasswordValidator,
  updateProfileValidator,
  changePasswordValidator,
  companyValidator,
  jobCreateValidator,
  jobUpdateValidator,
  applyJobValidator,
  applicationStatusValidator,
  interviewCreateValidator,
  interviewUpdateValidator,
  adminUserStatusValidator,
  adminApprovalValidator,
  objectIdValidator,
};
