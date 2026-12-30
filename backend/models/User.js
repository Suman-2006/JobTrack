const crypto = require('crypto');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const USER_ROLES = ['jobseeker', 'recruiter', 'admin'];
const ACCOUNT_STATUSES = ['active', 'deactivated', 'suspended'];

const educationSchema = new mongoose.Schema(
  {
    institution: { type: String, trim: true, maxlength: 150, required: true },
    degree: { type: String, trim: true, maxlength: 150, required: true },
    fieldOfStudy: { type: String, trim: true, maxlength: 150, default: '' },
    startYear: { type: String, trim: true, maxlength: 20, default: '' },
    endYear: { type: String, trim: true, maxlength: 20, default: '' },
    grade: { type: String, trim: true, maxlength: 40, default: '' },
  },
  { _id: true }
);

const experienceSchema = new mongoose.Schema(
  {
    company: { type: String, trim: true, maxlength: 150, required: true },
    role: { type: String, trim: true, maxlength: 150, required: true },
    location: { type: String, trim: true, maxlength: 120, default: '' },
    startDate: { type: String, trim: true, maxlength: 30, default: '' },
    endDate: { type: String, trim: true, maxlength: 30, default: '' },
    current: { type: Boolean, default: false },
    description: { type: String, trim: true, maxlength: 1500, default: '' },
  },
  { _id: true }
);

const resumeSchema = new mongoose.Schema(
  {
    fileName: { type: String, trim: true, maxlength: 200, required: true },
    publicId: { type: String, required: true },
    resourceType: { type: String, default: 'raw' },
    deliveryType: { type: String, default: 'authenticated' },
    size: { type: Number, default: 0 },
    isDefault: { type: Boolean, default: false },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        'Please provide a valid email address',
      ],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false,
    },
    role: {
      type: String,
      enum: {
        values: USER_ROLES,
        message: 'Role must be jobseeker, recruiter, or admin',
      },
      default: 'jobseeker',
      index: true,
    },
    accountStatus: {
      type: String,
      enum: {
        values: ACCOUNT_STATUSES,
        message: 'Account status must be active, deactivated, or suspended',
      },
      default: 'active',
      index: true,
    },
    profilePicture: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    phone: { type: String, trim: true, maxlength: 30, default: '' },
    location: { type: String, trim: true, maxlength: 120, default: '' },
    headline: { type: String, trim: true, maxlength: 180, default: '' },
    careerObjective: { type: String, trim: true, maxlength: 2000, default: '' },
    education: { type: [educationSchema], default: [] },
    experience: { type: [experienceSchema], default: [] },
    skills: { type: [String], default: [] },
    certifications: { type: [String], default: [] },
    linkedinUrl: { type: String, trim: true, maxlength: 300, default: '' },
    githubUrl: { type: String, trim: true, maxlength: 300, default: '' },
    resumes: { type: [resumeSchema], default: [] },
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpire: { type: Date, select: false },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.password;
        delete ret.resetPasswordToken;
        delete ret.resetPasswordExpire;
        delete ret.__v;
        // Never leak raw private Cloudinary publicIds for resumes in generic user JSON
        if (Array.isArray(ret.resumes)) {
          ret.resumes = ret.resumes.map((r) => ({
            _id: r._id,
            fileName: r.fileName,
            size: r.size,
            isDefault: r.isDefault,
            uploadedAt: r.uploadedAt,
          }));
        }
        return ret;
      },
    },
  }
);

// Hash password whenever it is created or modified
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    return next();
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare candidate plaintext password against stored bcrypt hash
userSchema.methods.matchPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

// Generate a single-use password reset token (store SHA-256 hash in DB, expires in 15 min)
userSchema.methods.createPasswordResetToken = function () {
  const rawToken = crypto.randomBytes(32).toString('hex');
  this.resetPasswordToken = crypto
    .createHash('sha256')
    .update(rawToken)
    .digest('hex');
  this.resetPasswordExpire = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
  return rawToken;
};

userSchema.index({ name: 'text', email: 'text' });

const User = mongoose.model('User', userSchema);

module.exports = User;
module.exports.USER_ROLES = USER_ROLES;
module.exports.ACCOUNT_STATUSES = ACCOUNT_STATUSES;
