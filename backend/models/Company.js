const mongoose = require('mongoose');

const APPROVAL_STATUSES = ['pending', 'approved', 'rejected'];
const COMPANY_SIZES = [
  '1-10',
  '11-50',
  '51-200',
  '201-500',
  '501-1000',
  '1000+',
];

const companySchema = new mongoose.Schema(
  {
    recruiterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      minlength: [2, 'Company name must be at least 2 characters'],
      maxlength: [140, 'Company name cannot exceed 140 characters'],
    },
    logo: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    description: {
      type: String,
      trim: true,
      maxlength: [3000, 'Description cannot exceed 3000 characters'],
      default: '',
    },
    website: {
      type: String,
      trim: true,
      maxlength: [300, 'Website cannot exceed 300 characters'],
      default: '',
    },
    location: {
      type: String,
      trim: true,
      maxlength: [150, 'Location cannot exceed 150 characters'],
      default: '',
    },
    industry: {
      type: String,
      trim: true,
      maxlength: [100, 'Industry cannot exceed 100 characters'],
      default: '',
    },
    companySize: {
      type: String,
      enum: {
        values: ['', ...COMPANY_SIZES],
        message: 'Invalid company size selected',
      },
      default: '',
    },
    contactEmail: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: [150, 'Contact email cannot exceed 150 characters'],
      default: '',
    },
    contactPhone: {
      type: String,
      trim: true,
      maxlength: [30, 'Contact phone cannot exceed 30 characters'],
      default: '',
    },
    approvalStatus: {
      type: String,
      enum: APPROVAL_STATUSES,
      default: 'pending',
      index: true,
    },
    rejectionReason: {
      type: String,
      trim: true,
      maxlength: [500, 'Rejection reason cannot exceed 500 characters'],
      default: '',
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

companySchema.index({ name: 'text', industry: 'text', location: 'text' });

const Company = mongoose.model('Company', companySchema);

module.exports = Company;
module.exports.APPROVAL_STATUSES = APPROVAL_STATUSES;
module.exports.COMPANY_SIZES = COMPANY_SIZES;
