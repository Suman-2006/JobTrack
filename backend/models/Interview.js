const mongoose = require('mongoose');

const INTERVIEW_MODES = ['Online', 'Offline'];
const INTERVIEW_STATUSES = ['Scheduled', 'Rescheduled', 'Completed', 'Cancelled'];

const interviewSchema = new mongoose.Schema(
  {
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: true,
      index: true,
    },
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
    scheduledAt: {
      type: Date,
      required: [true, 'Interview date and time are required'],
      index: true,
    },
    durationMinutes: {
      type: Number,
      min: 10,
      max: 480,
      default: 45,
    },
    mode: {
      type: String,
      enum: INTERVIEW_MODES,
      default: 'Online',
    },
    locationOrLink: {
      type: String,
      required: [true, 'Meeting link or interview location is required'],
      trim: true,
      maxlength: 500,
    },
    round: {
      type: String,
      trim: true,
      maxlength: 120,
      default: 'Technical Interview',
    },
    instructions: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
    message: {
      type: String,
      trim: true,
      maxlength: 1500,
      default: '',
    },
    status: {
      type: String,
      enum: INTERVIEW_STATUSES,
      default: 'Scheduled',
      index: true,
    },
    feedback: {
      type: String,
      trim: true,
      maxlength: 2000,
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

interviewSchema.index({ applicantId: 1, scheduledAt: 1 });
interviewSchema.index({ recruiterId: 1, scheduledAt: 1 });

const Interview = mongoose.model('Interview', interviewSchema);

module.exports = Interview;
module.exports.INTERVIEW_MODES = INTERVIEW_MODES;
module.exports.INTERVIEW_STATUSES = INTERVIEW_STATUSES;
