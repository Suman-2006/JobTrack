const mongoose = require('mongoose');

const APPLICATION_STATUSES = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview Scheduled',
  'Interview Completed',
  'Selected',
  'Rejected',
  'Withdrawn',
];

const VERIFICATION_STATUSES = ['pending', 'verified', 'rejected'];

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: APPLICATION_STATUSES,
      required: true,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const answerSchema = new mongoose.Schema(
  {
    question: { type: String, trim: true, maxlength: 400 },
    answer: { type: String, trim: true, maxlength: 2000 },
  },
  { _id: false }
);

const applicationSchema = new mongoose.Schema(
  {
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
      index: true,
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    recruiterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    applicantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    applicantName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    applicantEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    applicantPhone: {
      type: String,
      trim: true,
      maxlength: 30,
      default: '',
    },
    resume: {
      fileName: { type: String, required: true },
      publicId: { type: String, required: true },
      resourceType: { type: String, default: 'raw' },
      deliveryType: { type: String, default: 'authenticated' },
      size: { type: Number, default: 0 },
      uploadedAt: { type: Date, default: Date.now },
    },
    coverLetter: {
      type: String,
      trim: true,
      maxlength: 4000,
      default: '',
    },
    answers: {
      type: [answerSchema],
      default: [],
    },
    status: {
      type: String,
      enum: APPLICATION_STATUSES,
      default: 'Applied',
      index: true,
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
    recruiterFeedback: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
    recruiterNotes: {
      type: String,
      trim: true,
      maxlength: 3000,
      default: '',
      select: false, // Private to recruiters/admins; never exposed to applicants
    },
    verificationStatus: {
      type: String,
      enum: VERIFICATION_STATUSES,
      default: 'pending',
      index: true,
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    verificationNote: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.__v;
        // Never expose raw private Cloudinary publicId in public JSON responses
        if (ret.resume && ret.resume.publicId) {
          ret.resume = {
            fileName: ret.resume.fileName,
            size: ret.resume.size,
            uploadedAt: ret.resume.uploadedAt,
          };
        }
        return ret;
      },
    },
  }
);

// Prevent duplicate applications to the same job by the same user
applicationSchema.index({ jobId: 1, applicantId: 1 }, { unique: true });
applicationSchema.index({ applicantId: 1, createdAt: -1 });
applicationSchema.index({ recruiterId: 1, status: 1, createdAt: -1 });

applicationSchema.index({ recruiterId: 1, verificationStatus: 1, status: 1, createdAt: -1 });

const Application = mongoose.model('Application', applicationSchema);

module.exports = Application;
module.exports.APPLICATION_STATUSES = APPLICATION_STATUSES;
module.exports.VERIFICATION_STATUSES = VERIFICATION_STATUSES;
