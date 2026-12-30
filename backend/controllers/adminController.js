const User = require('../models/User');
const Company = require('../models/Company');
const Job = require('../models/Job');
const Application = require('../models/Application');
const Interview = require('../models/Interview');
const { createNotification } = require('../utils/notifications');
const { buildLastSixMonths } = require('./applicationController');

const escapeRegex = (value) => String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * @desc    Admin platform overview metrics and charts
 * @route   GET /api/admin/dashboard
 * @access  Private (admin)
 */
const getAdminDashboard = async (_req, res, next) => {
  try {
    const now = new Date();
    const sixMonthsAgo = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1)
    );

    const [
      totalUsers,
      totalRecruiters,
      totalCompanies,
      pendingCompanies,
      totalJobs,
      activeJobs,
      pendingJobs,
      totalApplications,
      pendingApplications,
      totalInterviews,
      recentUsers,
      monthlySignupsRaw,
      monthlyAppsRaw,
    ] = await Promise.all([
      User.countDocuments({ role: 'jobseeker' }),
      User.countDocuments({ role: 'recruiter' }),
      Company.countDocuments(),
      Company.countDocuments({ approvalStatus: 'pending' }),
      Job.countDocuments(),
      Job.countDocuments({ status: 'published', approvalStatus: 'approved' }),
      Job.countDocuments({ approvalStatus: 'pending' }),
      Application.countDocuments(),
      Application.countDocuments({ verificationStatus: 'pending' }),
      Interview.countDocuments(),
      User.find().select('name email role accountStatus createdAt').sort({ createdAt: -1 }).limit(8).lean(),
      User.aggregate([
        { $match: { createdAt: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
      ]),
      Application.aggregate([
        { $match: { createdAt: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const signupMap = new Map(monthlySignupsRaw.map((m) => [m._id, m.count]));
    const appMap = new Map(monthlyAppsRaw.map((m) => [m._id, m.count]));
    const monthlyTrend = buildLastSixMonths(now).map((b) => ({
      month: b.month,
      users: signupMap.get(b.key) || 0,
      applications: appMap.get(b.key) || 0,
    }));

    return res.status(200).json({
      success: true,
      message: 'Admin dashboard retrieved',
      data: {
        summary: {
          totalUsers,
          totalRecruiters,
          totalCompanies,
          pendingCompanies,
          totalJobs,
          activeJobs,
          pendingJobs,
          totalApplications,
          pendingApplications,
          totalInterviews,
        },
        monthlyTrend,
        recentUsers,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    List users with optional search/role/status filters
 * @route   GET /api/admin/users
 * @access  Private (admin)
 */
const getUsers = async (req, res, next) => {
  try {
    const { search = '', role = '', accountStatus = '' } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (accountStatus) filter.accountStatus = accountStatus;
    if (search && search.trim()) {
      const safe = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ name: safe }, { email: safe }];
    }

    const users = await User.find(filter)
      .select('name email role accountStatus location headline profilePicture createdAt')
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    return res.status(200).json({
      success: true,
      message: 'Users retrieved successfully',
      data: { users },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Activate, deactivate, or suspend a user account
 * @route   PUT /api/admin/users/:id/status
 * @access  Private (admin)
 */
const updateUserStatus = async (req, res, next) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot change your own admin account status.',
      });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { $set: { accountStatus: req.body.accountStatus } },
      { new: true, runValidators: true }
    ).select('name email role accountStatus createdAt');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    return res.status(200).json({
      success: true,
      message: `Account status updated to ${user.accountStatus}.`,
      data: { user },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    List recruiters with their associated company profiles
 * @route   GET /api/admin/recruiters
 * @access  Private (admin)
 */
const getRecruiters = async (_req, res, next) => {
  try {
    const recruiters = await User.find({ role: 'recruiter' })
      .select('name email accountStatus createdAt')
      .sort({ createdAt: -1 })
      .lean();

    const companies = await Company.find().lean();
    const companyMap = new Map(companies.map((c) => [c.recruiterId.toString(), c]));

    const combined = recruiters.map((r) => ({
      ...r,
      company: companyMap.get(r._id.toString()) || null,
    }));

    return res.status(200).json({
      success: true,
      message: 'Recruiters retrieved successfully',
      data: { recruiters: combined },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    List all companies for admin approval management
 * @route   GET /api/admin/companies
 * @access  Private (admin)
 */
const getCompanies = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.approvalStatus) {
      filter.approvalStatus = req.query.approvalStatus;
    }

    const companies = await Company.find(filter)
      .populate('recruiterId', 'name email accountStatus createdAt')
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      message: 'Companies retrieved successfully',
      data: {
        companies: companies.map((c) => ({ ...c, recruiter: c.recruiterId })),
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Approve or reject a company profile
 * @route   PUT /api/admin/companies/:id/approve
 * @access  Private (admin)
 */
const updateCompanyApproval = async (req, res, next) => {
  try {
    const { approvalStatus, rejectionReason = '' } = req.body;
    const company = await Company.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          approvalStatus,
          rejectionReason: approvalStatus === 'rejected' ? rejectionReason.trim() : '',
        },
      },
      { new: true, runValidators: true }
    );

    if (!company) {
      return res.status(404).json({ success: false, message: 'Company not found.' });
    }

    await createNotification({
      userId: company.recruiterId,
      type: approvalStatus === 'approved' ? 'company_approved' : 'company_rejected',
      title:
        approvalStatus === 'approved'
          ? 'Company approved!'
          : approvalStatus === 'rejected'
          ? 'Company review update'
          : 'Company pending review',
      message:
        approvalStatus === 'approved'
          ? `${company.name} has been approved. Your approved jobs can now be viewed by job seekers.`
          : approvalStatus === 'rejected'
          ? `${company.name} was rejected${rejectionReason ? `: ${rejectionReason}` : '.'}`
          : `${company.name} is back under review.`,
      link: '/recruiter/company',
    });

    return res.status(200).json({
      success: true,
      message: `Company ${approvalStatus}.`,
      data: { company },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    List all job postings for moderation
 * @route   GET /api/admin/jobs
 * @access  Private (admin)
 */
const getAllJobs = async (req, res, next) => {
  try {
    const { approvalStatus = '', status = '', search = '' } = req.query;
    const filter = {};
    if (approvalStatus) filter.approvalStatus = approvalStatus;
    if (status) filter.status = status;
    if (search && search.trim()) {
      const safe = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ title: safe }, { location: safe }];
    }

    const jobs = await Job.find(filter)
      .populate('companyId', 'name logo approvalStatus')
      .populate('recruiterId', 'name email')
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      message: 'Jobs retrieved successfully',
      data: {
        jobs: jobs.map((j) => ({
          ...j,
          company: j.companyId,
          recruiter: j.recruiterId,
        })),
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Approve or reject a job posting
 * @route   PUT /api/admin/jobs/:id/approve
 * @access  Private (admin)
 */
const updateJobApproval = async (req, res, next) => {
  try {
    const { approvalStatus, rejectionReason = '' } = req.body;
    const job = await Job.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          approvalStatus,
          rejectionReason: approvalStatus === 'rejected' ? rejectionReason.trim() : '',
        },
      },
      { new: true, runValidators: true }
    );

    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found.' });
    }

    await createNotification({
      userId: job.recruiterId,
      type: approvalStatus === 'approved' ? 'job_approved' : 'job_rejected',
      title:
        approvalStatus === 'approved'
          ? 'Job posting approved'
          : 'Job posting update',
      message:
        approvalStatus === 'approved'
          ? `Your job posting "${job.title}" has been approved.`
          : `Your job posting "${job.title}" was marked ${approvalStatus}${
              rejectionReason ? `: ${rejectionReason}` : '.'
            }`,
      link: '/recruiter/jobs',
    });

    return res.status(200).json({
      success: true,
      message: `Job posting ${approvalStatus}.`,
      data: { job },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Monitor all applications across the platform
 * @route   GET /api/admin/applications
 * @access  Private (admin)
 */
const getAllApplications = async (req, res, next) => {
  try {
    const filter = {};
    if (
      req.query.verificationStatus &&
      ['pending', 'verified', 'rejected'].includes(req.query.verificationStatus)
    ) {
      filter.verificationStatus = req.query.verificationStatus;
    }

    const applications = await Application.find(filter)
      .populate('jobId', 'title location')
      .populate('companyId', 'name approvalStatus')
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    return res.status(200).json({
      success: true,
      message: 'Applications retrieved',
      data: {
        applications: applications.map((a) => ({
          ...a,
          job: a.jobId,
          company: a.companyId,
          resume: a.resume ? { fileName: a.resume.fileName } : null,
        })),
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Verify or reject a job seeker application before exposing it to the recruiter dashboard
 * @route   PUT /api/admin/applications/:id/verify
 * @access  Private (admin)
 */
const verifyApplication = async (req, res, next) => {
  try {
    const { verificationStatus, verificationNote = '' } = req.body;
    if (!['verified', 'rejected', 'pending'].includes(verificationStatus)) {
      return res.status(400).json({
        success: false,
        message: 'verificationStatus must be verified, rejected, or pending.',
      });
    }

    const application = await Application.findById(req.params.id)
      .populate('jobId', 'title')
      .populate('companyId', 'name');

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found.',
      });
    }

    application.verificationStatus = verificationStatus;
    application.verificationNote = String(verificationNote || '').trim();
    application.verifiedBy = req.user._id;
    application.verifiedAt = new Date();
    application.statusHistory.push({
      status: application.status,
      note:
        verificationStatus === 'verified'
          ? `Application verified by admin${application.verificationNote ? `: ${application.verificationNote}` : ' and forwarded to recruiter'}`
          : verificationStatus === 'rejected'
          ? `Application verification rejected by admin${application.verificationNote ? `: ${application.verificationNote}` : ''}`
          : 'Application returned to pending verification',
      changedBy: req.user._id,
      timestamp: new Date(),
    });
    await application.save();

    if (verificationStatus === 'verified') {
      await Promise.all([
        createNotification({
          userId: application.applicantId,
          type: 'status_updated',
          title: 'Application verified',
          message: `Your application for ${application.jobId?.title} at ${application.companyId?.name} has been verified and forwarded to the recruiter.`,
          link: `/my-applications/${application._id}`,
        }),
        createNotification({
          userId: application.recruiterId,
          type: 'application_received',
          title: 'New verified applicant received',
          message: `${application.applicantName} applied for ${application.jobId?.title} (verified by admin).`,
          link: `/recruiter/applicants?jobId=${application.jobId?._id || application.jobId}`,
        }),
      ]);
    } else if (verificationStatus === 'rejected') {
      await createNotification({
        userId: application.applicantId,
        type: 'status_updated',
        title: 'Application verification update',
        message: `Your application for ${application.jobId?.title} could not be verified${
          application.verificationNote ? `: ${application.verificationNote}` : '.'
        }`,
        link: `/my-applications/${application._id}`,
      });
    }

    return res.status(200).json({
      success: true,
      message: `Application marked as ${verificationStatus}.`,
      data: { application: application.toJSON() },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getAdminDashboard,
  getUsers,
  updateUserStatus,
  getRecruiters,
  getCompanies,
  updateCompanyApproval,
  getAllJobs,
  updateJobApproval,
  getAllApplications,
  verifyApplication,
};
