const mongoose = require('mongoose');

const JOB_EMPLOYMENT_TYPES = ['Full-time', 'Part-time', 'Internship', 'Contract'];
const WORK_MODES = ['Remote', 'Hybrid', 'On-site'];
const EXPERIENCE_LEVELS = [
  'Fresher',
  'Entry Level',
  'Mid Level',
  'Senior',
  'Lead',
];
const JOB_STATUSES = ['draft', 'published', 'closed'];
const APPROVAL_STATUSES = ['pending', 'approved', 'rejected'];

const jobSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: [true, 'Company profile is required before posting a job'],
      index: true,
    },
    recruiterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Job title is required'],
      trim: true,
      minlength: [2, 'Job title must be at least 2 characters'],
      maxlength: [140, 'Job title cannot exceed 140 characters'],
    },
    description: {
      type: String,
      required: [true, 'Job description is required'],
      trim: true,
      maxlength: [8000, 'Job description cannot exceed 8000 characters'],
    },
    responsibilities: {
      type: [String],
      default: [],
    },
    qualifications: {
      type: [String],
      default: [],
    },
    skills: {
      type: [String],
      default: [],
    },
    experienceRequired: {
      type: String,
      trim: true,
      maxlength: [80, 'Experience required cannot exceed 80 characters'],
      default: '0-1 years',
    },
    experienceLevel: {
      type: String,
      enum: EXPERIENCE_LEVELS,
      default: 'Entry Level',
      index: true,
    },
    salaryMin: {
      type: Number,
      min: 0,
      default: null,
    },
    salaryMax: {
      type: Number,
      min: 0,
      default: null,
    },
    salaryRange: {
      type: String,
      trim: true,
      maxlength: [100, 'Salary range cannot exceed 100 characters'],
      default: '',
    },
    employmentType: {
      type: String,
      enum: JOB_EMPLOYMENT_TYPES,
      default: 'Full-time',
      index: true,
    },
    workMode: {
      type: String,
      enum: WORK_MODES,
      default: 'On-site',
      index: true,
    },
    location: {
      type: String,
      required: [true, 'Job location is required'],
      trim: true,
      maxlength: [140, 'Location cannot exceed 140 characters'],
    },
    vacancies: {
      type: Number,
      min: [1, 'At least 1 vacancy is required'],
      max: [1000, 'Vacancies cannot exceed 1000'],
      default: 1,
    },
    deadline: {
      type: Date,
      default: null,
      index: true,
    },
    questions: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: JOB_STATUSES,
      default: 'draft',
      index: true,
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
    applicantsCount: {
      type: Number,
      default: 0,
      min: 0,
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

jobSchema.index({ status: 1, approvalStatus: 1, createdAt: -1 });
jobSchema.index({ title: 'text', description: 'text', skills: 'text', location: 'text' });

const Job = mongoose.model('Job', jobSchema);

module.exports = Job;
module.exports.JOB_EMPLOYMENT_TYPES = JOB_EMPLOYMENT_TYPES;
module.exports.WORK_MODES = WORK_MODES;
module.exports.EXPERIENCE_LEVELS = EXPERIENCE_LEVELS;
module.exports.JOB_STATUSES = JOB_STATUSES;
module.exports.APPROVAL_STATUSES = APPROVAL_STATUSES;
