const Application = require('../models/Application');
const Job = require('../models/Job');
const Company = require('../models/Company');
const Interview = require('../models/Interview');
const User = require('../models/User');
const {
  getSignedResumeUrl,
  fetchPrivateResumeBuffer,
} = require('../config/cloudinary');

const sanitizeDownloadFilename = (fileName = 'resume.pdf') => {
  const cleaned = String(fileName || 'resume.pdf')
    .replace(/[\r\n"]/g, '')
    .replace(/[^a-zA-Z0-9._\- ()]/g, '_')
    .trim();
  if (!cleaned) return 'resume.pdf';
  return /\.pdf$/i.test(cleaned) ? cleaned : `${cleaned}.pdf`;
};
const { createNotification } = require('../utils/notifications');

const ACTIVE_STATUSES = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview Scheduled',
  'Interview Completed',
];

const WITHDRAWABLE_STATUSES = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview Scheduled',
];

const buildLastSixMonths = (now = new Date()) => {
  const months = [];
  for (let offset = 5; offset >= 0; offset -= 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1));
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
    months.push({ key, month: label, count: 0 });
  }
  return months;
};

/**
 * @desc    Submit an application for an approved & published job
 * @route   POST /api/applications
 * @access  Private (jobseeker)
 */
const applyForJob = async (req, res, next) => {
  try {
    const {
      jobId,
      applicantName,
      applicantEmail,
      applicantPhone,
      resumeId,
      coverLetter,
      answers,
    } = req.body;

    const job = await Job.findOne({
      _id: jobId,
      status: 'published',
      approvalStatus: 'approved',
    }).populate('companyId', 'name approvalStatus');

    if (!job || job.companyId?.approvalStatus !== 'approved') {
      return res.status(404).json({
        success: false,
        message: 'This job listing is no longer accepting applications.',
      });
    }

    if (job.deadline && new Date(job.deadline) < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'The application deadline for this job has passed.',
      });
    }

    // Prevent duplicate applications
    const existing = await Application.findOne({
      jobId: job._id,
      applicantId: req.user._id,
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'You have already applied for this job.',
      });
    }

    const user = await User.findById(req.user._id);
    if (!user || !user.resumes || user.resumes.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please upload a PDF resume in your Profile before applying.',
      });
    }

    const selectedResume = resumeId
      ? user.resumes.id(resumeId)
      : user.resumes.find((r) => r.isDefault) || user.resumes[0];

    if (!selectedResume) {
      return res.status(400).json({
        success: false,
        message: 'Selected resume was not found. Please pick a valid resume.',
      });
    }

    const application = await Application.create({
      jobId: job._id,
      companyId: job.companyId._id,
      recruiterId: job.recruiterId,
      applicantId: req.user._id,
      applicantName: applicantName.trim(),
      applicantEmail: applicantEmail.trim().toLowerCase(),
      applicantPhone: String(applicantPhone || user.phone || '').trim(),
      resume: {
        fileName: selectedResume.fileName,
        publicId: selectedResume.publicId,
        resourceType: selectedResume.resourceType || 'raw',
        deliveryType: selectedResume.deliveryType || 'authenticated',
        size: selectedResume.size || 0,
        uploadedAt: selectedResume.uploadedAt || new Date(),
      },
      coverLetter: String(coverLetter || '').trim(),
      answers: Array.isArray(answers)
        ? answers.map((a) => ({
            question: String(a?.question || '').trim(),
            answer: String(a?.answer || '').trim(),
          }))
        : [],
      status: 'Applied',
      verificationStatus: 'pending',
      statusHistory: [
        {
          status: 'Applied',
          note: 'Application submitted (pending admin verification)',
          changedBy: req.user._id,
          timestamp: new Date(),
        },
      ],
    });

    await Job.findByIdAndUpdate(job._id, { $inc: { applicantsCount: 1 } });

    // Notify only the applicant on submission; recruiter is notified after admin verification
    await createNotification({
      userId: req.user._id,
      type: 'application_submitted',
      title: 'Application submitted',
      message: `Your application for ${job.title} at ${job.companyId.name} has been submitted and is awaiting admin verification before reaching the recruiter.`,
      link: `/my-applications/${application._id}`,
    });

    return res.status(201).json({
      success: true,
      message: 'Application submitted successfully!',
      data: { application: application.toJSON() },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'You have already applied for this job.',
      });
    }
    return next(error);
  }
};

/**
 * @desc    Get logged-in job seeker's applications with filtering tabs
 * @route   GET /api/applications/my-applications
 * @access  Private (jobseeker)
 */
const getMyApplications = async (req, res, next) => {
  try {
    const { tab = 'all', status = '' } = req.query;
    const filter = { applicantId: req.user._id };

    if (status) {
      filter.status = status;
    } else if (tab === 'active') {
      filter.status = { $in: ACTIVE_STATUSES };
    } else if (tab === 'interview') {
      filter.status = { $in: ['Interview Scheduled', 'Interview Completed'] };
    } else if (tab === 'selected') {
      filter.status = 'Selected';
    } else if (tab === 'rejected') {
      filter.status = 'Rejected';
    }

    const applications = await Application.find(filter)
      .populate('jobId', 'title location employmentType workMode salaryRange deadline status')
      .populate('companyId', 'name logo industry location website')
      .sort({ updatedAt: -1 })
      .lean();

    // Attach upcoming interview for each application
    const appIds = applications.map((a) => a._id);
    const interviews =
      appIds.length > 0
        ? await Interview.find({
            applicationId: { $in: appIds },
            status: { $in: ['Scheduled', 'Rescheduled'] },
          })
            .sort({ scheduledAt: 1 })
            .lean()
        : [];

    const interviewMap = new Map();
    for (const interview of interviews) {
      const key = interview.applicationId.toString();
      if (!interviewMap.has(key)) {
        interviewMap.set(key, interview);
      }
    }

    const safeApplications = applications.map((app) => ({
      ...app,
      job: app.jobId,
      company: app.companyId,
      resume: app.resume
        ? {
            fileName: app.resume.fileName,
            size: app.resume.size,
            uploadedAt: app.resume.uploadedAt,
          }
        : null,
      nextInterview: interviewMap.get(app._id.toString()) || null,
    }));

    return res.status(200).json({
      success: true,
      message: 'Applications retrieved successfully',
      data: { applications: safeApplications },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Dashboard analytics for logged-in job seeker
 * @route   GET /api/applications/stats/dashboard
 * @access  Private (jobseeker)
 */
const getJobSeekerDashboard = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const now = new Date();
    const sixMonthsAgo = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1)
    );

    const [
      statusCountsRaw,
      monthlyRaw,
      recentApps,
      upcomingInterviews,
    ] = await Promise.all([
      Application.aggregate([
        { $match: { applicantId: userId } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Application.aggregate([
        { $match: { applicantId: userId, createdAt: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Application.find({ applicantId: userId })
        .populate('jobId', 'title location employmentType workMode')
        .populate('companyId', 'name logo')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Interview.find({
        applicantId: userId,
        status: { $in: ['Scheduled', 'Rescheduled'] },
        scheduledAt: { $gte: new Date(Date.now() - 2 * 60 * 60 * 1000) },
      })
        .populate('jobId', 'title')
        .populate('companyId', 'name logo')
        .sort({ scheduledAt: 1 })
        .limit(5)
        .lean(),
    ]);

    const statusOrder = [
      'Applied',
      'Under Review',
      'Shortlisted',
      'Interview Scheduled',
      'Interview Completed',
      'Selected',
      'Rejected',
      'Withdrawn',
    ];
    const counts = statusOrder.reduce((acc, s) => ({ ...acc, [s]: 0 }), {});
    let total = 0;
    for (const row of statusCountsRaw) {
      if (Object.prototype.hasOwnProperty.call(counts, row._id)) {
        counts[row._id] = row.count;
      }
      total += row.count;
    }

    const monthlyMap = new Map(monthlyRaw.map((m) => [m._id, m.count]));
    const monthlyActivity = buildLastSixMonths(now).map((b) => ({
      month: b.month,
      key: b.key,
      count: monthlyMap.get(b.key) || 0,
    }));

    return res.status(200).json({
      success: true,
      message: 'Dashboard statistics retrieved',
      data: {
        summary: {
          total,
          applied: counts.Applied,
          underReview: counts['Under Review'],
          shortlisted: counts.Shortlisted,
          interviews:
            counts['Interview Scheduled'] + counts['Interview Completed'],
          selected: counts.Selected,
          rejected: counts.Rejected,
          withdrawn: counts.Withdrawn,
        },
        statusDistribution: statusOrder.map((status) => ({
          status,
          count: counts[status],
        })),
        monthlyActivity,
        recentApplications: recentApps.map((app) => ({
          ...app,
          job: app.jobId,
          company: app.companyId,
        })),
        upcomingInterviews,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Get single application details (applicant sees own without private notes; recruiter sees own job's with notes)
 * @route   GET /api/applications/:id
 * @access  Private (jobseeker, recruiter, admin)
 */
const getApplicationById = async (req, res, next) => {
  try {
    const query = Application.findById(req.params.id)
      .populate('jobId')
      .populate('companyId', 'name logo industry location website description')
      .populate(
        'applicantId',
        'name email phone location headline careerObjective profilePicture education experience skills certifications linkedinUrl githubUrl'
      );

    if (req.user.role === 'recruiter' || req.user.role === 'admin') {
      query.select('+recruiterNotes');
    }

    const application = await query;
    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found.',
      });
    }

    const isApplicant =
      application.applicantId._id.toString() === req.user._id.toString();
    const isRecruiterOwner =
      req.user.role === 'recruiter' &&
      application.recruiterId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isApplicant && !isRecruiterOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to view this application.',
      });
    }

    // Recruiters may view detailed applicant information only after admin verification
    if (
      isRecruiterOwner &&
      !isAdmin &&
      application.verificationStatus !== 'verified'
    ) {
      return res.status(403).json({
        success: false,
        message:
          'This application is pending admin verification and is not yet available to recruiters.',
      });
    }

    const interviews = await Interview.find({ applicationId: application._id })
      .sort({ scheduledAt: -1 })
      .lean();

    const json = application.toJSON();
    if (!isRecruiterOwner && !isAdmin) {
      delete json.recruiterNotes;
    }

    return res.status(200).json({
      success: true,
      message: 'Application retrieved successfully',
      data: {
        application: {
          ...json,
          job: json.jobId,
          company: json.companyId,
          applicant: json.applicantId,
          interviews,
        },
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Preview or download an application's resume.
 *          Strictly restricted to the applicant, owning recruiter, or admin.
 *          When `?stream=true`, proxies verified PDF bytes directly with proper headers.
 * @route   GET /api/applications/:id/resume
 * @access  Private
 */
const getApplicationResumeUrl = async (req, res, next) => {
  try {
    const application = await Application.findById(req.params.id);
    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found.',
      });
    }

    const isApplicant =
      application.applicantId.toString() === req.user._id.toString();
    const isRecruiterOwner =
      req.user.role === 'recruiter' &&
      application.recruiterId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isApplicant && !isRecruiterOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to access this resume.',
      });
    }

    if (
      isRecruiterOwner &&
      !isAdmin &&
      application.verificationStatus !== 'verified'
    ) {
      return res.status(403).json({
        success: false,
        message:
          'Applicant resume is available only after admin verification.',
      });
    }

    if (!application.resume?.publicId) {
      return res.status(404).json({
        success: false,
        message: 'No resume file is attached to this application.',
      });
    }

    const attachment = req.query.download === 'true';

    if (req.query.stream === 'true') {
      const pdfBuffer = await fetchPrivateResumeBuffer(application.resume.publicId, {
        resourceType: application.resume.resourceType || 'raw',
        deliveryType: application.resume.deliveryType || 'authenticated',
        expiresInSeconds: 300,
      });
      const safeName = sanitizeDownloadFilename(application.resume.fileName);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `${attachment ? 'attachment' : 'inline'}; filename="${safeName}"`
      );
      res.setHeader('Content-Length', pdfBuffer.length);
      res.setHeader('Cache-Control', 'private, no-store, max-age=0');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      return res.status(200).send(pdfBuffer);
    }

    const url = getSignedResumeUrl(application.resume.publicId, {
      resourceType: application.resume.resourceType || 'raw',
      deliveryType: application.resume.deliveryType || 'authenticated',
      expiresInSeconds: 300,
      attachment,
    });

    return res.status(200).json({
      success: true,
      message: 'Signed resume URL generated',
      data: {
        url,
        fileName: application.resume.fileName,
        expiresInSeconds: 300,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Withdraw an application owned by the logged-in job seeker
 * @route   PUT /api/applications/:id/withdraw
 * @access  Private (jobseeker)
 */
const withdrawApplication = async (req, res, next) => {
  try {
    const application = await Application.findOne({
      _id: req.params.id,
      applicantId: req.user._id,
    }).populate('jobId', 'title');

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found.',
      });
    }

    if (!WITHDRAWABLE_STATUSES.includes(application.status)) {
      return res.status(400).json({
        success: false,
        message: `Applications with status "${application.status}" cannot be withdrawn.`,
      });
    }

    application.status = 'Withdrawn';
    application.statusHistory.push({
      status: 'Withdrawn',
      note: String(req.body?.note || 'Withdrawn by candidate').trim(),
      changedBy: req.user._id,
      timestamp: new Date(),
    });
    await application.save();

    await createNotification({
      userId: application.recruiterId,
      type: 'application_withdrawn',
      title: 'Application withdrawn',
      message: `${application.applicantName} withdrew their application for ${
        application.jobId?.title || 'your job posting'
      }.`,
      link: `/recruiter/applicants?jobId=${application.jobId?._id || application.jobId}`,
    });

    return res.status(200).json({
      success: true,
      message: 'Application withdrawn successfully.',
      data: { application: application.toJSON() },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Get all applications submitted to a specific job owned by the recruiter
 * @route   GET /api/applications/job/:jobId
 * @access  Private (recruiter, admin)
 */
const getApplicationsByJob = async (req, res, next) => {
  try {
    const jobQuery =
      req.user.role === 'admin'
        ? { _id: req.params.jobId }
        : { _id: req.params.jobId, recruiterId: req.user._id };

    const job = await Job.findOne(jobQuery);
    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found or you do not have permission to view its applicants.',
      });
    }

    const appFilter =
      req.user.role === 'admin'
        ? { jobId: job._id }
        : { jobId: job._id, verificationStatus: 'verified' };

    const applications = await Application.find(appFilter)
      .select('+recruiterNotes')
      .populate(
        'applicantId',
        'name email phone location headline profilePicture education experience skills certifications linkedinUrl githubUrl'
      )
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      message: 'Job applications retrieved successfully',
      data: {
        job,
        applications: applications.map((a) => ({
          ...a.toJSON(),
          applicant: a.applicantId,
        })),
      },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  applyForJob,
  getMyApplications,
  getJobSeekerDashboard,
  getApplicationById,
  getApplicationResumeUrl,
  withdrawApplication,
  getApplicationsByJob,
  buildLastSixMonths,
};
