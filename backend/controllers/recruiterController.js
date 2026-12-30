const Job = require('../models/Job');
const Company = require('../models/Company');
const Application = require('../models/Application');
const Interview = require('../models/Interview');
const { createNotification } = require('../utils/notifications');
const { buildLastSixMonths } = require('./applicationController');

const escapeRegex = (value) => String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * @desc    Get recruiter dashboard statistics & charts
 * @route   GET /api/recruiter/dashboard
 * @access  Private (recruiter)
 */
const getRecruiterDashboard = async (req, res, next) => {
  try {
    const recruiterId = req.user._id;
    const now = new Date();
    const sixMonthsAgo = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1)
    );

    const [
      company,
      jobStatsRaw,
      appStatsRaw,
      monthlyAppsRaw,
      recentApplications,
      upcomingInterviews,
      pendingVerificationCount,
    ] = await Promise.all([
      Company.findOne({ recruiterId }).lean(),
      Job.aggregate([
        { $match: { recruiterId } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Application.aggregate([
        { $match: { recruiterId, verificationStatus: 'verified' } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Application.aggregate([
        {
          $match: {
            recruiterId,
            verificationStatus: 'verified',
            createdAt: { $gte: sixMonthsAgo },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Application.find({ recruiterId, verificationStatus: 'verified' })
        .populate('jobId', 'title')
        .sort({ createdAt: -1 })
        .limit(6)
        .lean(),
      Interview.find({
        recruiterId,
        status: { $in: ['Scheduled', 'Rescheduled'] },
        scheduledAt: { $gte: new Date(Date.now() - 2 * 60 * 60 * 1000) },
      })
        .populate('jobId', 'title')
        .populate('applicantId', 'name email')
        .sort({ scheduledAt: 1 })
        .limit(5)
        .lean(),
      Application.countDocuments({
        recruiterId,
        verificationStatus: 'pending',
      }),
    ]);

    const jobCounts = { draft: 0, published: 0, closed: 0 };
    let totalJobs = 0;
    for (const row of jobStatsRaw) {
      if (Object.prototype.hasOwnProperty.call(jobCounts, row._id)) {
        jobCounts[row._id] = row.count;
      }
      totalJobs += row.count;
    }

    const appStatusOrder = [
      'Applied',
      'Under Review',
      'Shortlisted',
      'Interview Scheduled',
      'Interview Completed',
      'Selected',
      'Rejected',
      'Withdrawn',
    ];
    const appCounts = appStatusOrder.reduce((acc, s) => ({ ...acc, [s]: 0 }), {});
    let totalApplicants = 0;
    for (const row of appStatsRaw) {
      if (Object.prototype.hasOwnProperty.call(appCounts, row._id)) {
        appCounts[row._id] = row.count;
      }
      totalApplicants += row.count;
    }

    const monthlyMap = new Map(monthlyAppsRaw.map((m) => [m._id, m.count]));
    const monthlyActivity = buildLastSixMonths(now).map((b) => ({
      month: b.month,
      key: b.key,
      count: monthlyMap.get(b.key) || 0,
    }));

    return res.status(200).json({
      success: true,
      message: 'Recruiter dashboard retrieved',
      data: {
        company,
        summary: {
          totalJobs,
          activeJobs: jobCounts.published,
          draftJobs: jobCounts.draft,
          closedJobs: jobCounts.closed,
          totalApplicants,
          pendingVerification: pendingVerificationCount,
          shortlisted: appCounts.Shortlisted,
          interviewsScheduled: appCounts['Interview Scheduled'],
          selected: appCounts.Selected,
          rejected: appCounts.Rejected,
        },
        statusDistribution: appStatusOrder.map((status) => ({
          status,
          count: appCounts[status],
        })),
        monthlyActivity,
        recentApplications: recentApplications.map((a) => ({
          ...a,
          job: a.jobId,
          resume: a.resume
            ? { fileName: a.resume.fileName, size: a.resume.size }
            : null,
        })),
        upcomingInterviews,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Get all jobs created by the logged-in recruiter
 * @route   GET /api/recruiter/jobs
 * @access  Private (recruiter)
 */
const getRecruiterJobs = async (req, res, next) => {
  try {
    const filter = {
      recruiterId: req.user._id,
      verificationStatus: 'verified',
    };
    if (req.query.status) filter.status = req.query.status;
    if (req.query.approvalStatus) filter.approvalStatus = req.query.approvalStatus;

    const jobs = await Job.find(filter)
      .populate('companyId', 'name logo approvalStatus')
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      message: 'Recruiter jobs retrieved',
      data: {
        jobs: jobs.map((j) => ({ ...j, company: j.companyId })),
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Get all applicants across the recruiter's own job postings
 * @route   GET /api/recruiter/applicants
 * @access  Private (recruiter)
 */
const getRecruiterApplicants = async (req, res, next) => {
  try {
    const { jobId = '', status = '', search = '' } = req.query;
    const filter = {
      recruiterId: req.user._id,
      verificationStatus: 'verified',
    };

    if (jobId) filter.jobId = jobId;
    if (status) filter.status = status;
    if (search && search.trim()) {
      const safe = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ applicantName: safe }, { applicantEmail: safe }];
    }

    const applications = await Application.find(filter)
      .select('+recruiterNotes')
      .populate('jobId', 'title location employmentType workMode')
      .populate(
        'applicantId',
        'name email phone location headline careerObjective profilePicture education experience skills certifications linkedinUrl githubUrl'
      )
      .sort({ createdAt: -1 });

    const formatted = applications.map((app) => {
      const json = app.toJSON();
      return {
        ...json,
        job: json.jobId,
        applicant: json.applicantId,
      };
    });

    return res.status(200).json({
      success: true,
      message: 'Applicants retrieved successfully',
      data: { applications: formatted },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Update application status, feedback, and private recruiter notes
 * @route   PUT /api/recruiter/applications/:id/status
 * @access  Private (recruiter)
 */
const updateApplicationStatus = async (req, res, next) => {
  try {
    const { status, recruiterFeedback, recruiterNotes, note } = req.body;

    const application = await Application.findOne({
      _id: req.params.id,
      recruiterId: req.user._id,
      verificationStatus: 'verified',
    })
      .select('+recruiterNotes')
      .populate('jobId', 'title')
      .populate('companyId', 'name');

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found or you do not have permission to update it.',
      });
    }

    const previousStatus = application.status;
    application.status = status;

    if (typeof recruiterFeedback === 'string') {
      application.recruiterFeedback = recruiterFeedback.trim();
    }
    if (typeof recruiterNotes === 'string') {
      application.recruiterNotes = recruiterNotes.trim();
    }

    if (status !== previousStatus || note) {
      application.statusHistory.push({
        status,
        note: String(note || `Status updated to ${status}`).trim(),
        changedBy: req.user._id,
        timestamp: new Date(),
      });
    }

    await application.save();

    if (status !== previousStatus) {
      let type = 'status_updated';
      if (status === 'Shortlisted') type = 'shortlisted';
      else if (status === 'Selected') type = 'selected';
      else if (status === 'Rejected') type = 'rejected';

      await createNotification({
        userId: application.applicantId,
        type,
        title: `Application ${status}`,
        message: `${application.companyId.name} updated your ${application.jobId.title} application status to "${status}".`,
        link: `/my-applications/${application._id}`,
      });
    }

    return res.status(200).json({
      success: true,
      message: `Application updated to "${status}".`,
      data: {
        application: application.toJSON(),
      },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getRecruiterDashboard,
  getRecruiterJobs,
  getRecruiterApplicants,
  updateApplicationStatus,
};
