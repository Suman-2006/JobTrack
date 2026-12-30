const Job = require('../models/Job');
const Company = require('../models/Company');
const Application = require('../models/Application');
const SavedJob = require('../models/SavedJob');

const escapeRegex = (value) => String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const cleanList = (val) => {
  if (Array.isArray(val)) {
    return val.map((item) => String(item || '').trim()).filter(Boolean);
  }
  if (typeof val === 'string') {
    return val
      .split(/\r?\n|,/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
};

const formatSalaryRange = (salaryMin, salaryMax, providedRange) => {
  if (providedRange && String(providedRange).trim()) {
    return String(providedRange).trim();
  }
  if (salaryMin && salaryMax) {
    return `$${Number(salaryMin).toLocaleString()} – $${Number(salaryMax).toLocaleString()}`;
  }
  if (salaryMin) return `From $${Number(salaryMin).toLocaleString()}`;
  if (salaryMax) return `Up to $${Number(salaryMax).toLocaleString()}`;
  return '';
};

/**
 * @desc    Browse approved & published jobs with search, filters, sorting, and pagination
 * @route   GET /api/jobs
 * @access  Public (optionalAuth enriches isSaved/hasApplied)
 */
const getJobs = async (req, res, next) => {
  try {
    const {
      search = '',
      location = '',
      skills = '',
      employmentType = '',
      workMode = '',
      experienceLevel = '',
      minSalary = '',
      maxSalary = '',
      sort = 'newest',
      page = '1',
      limit = '12',
    } = req.query;

    const filter = {
      status: 'published',
      approvalStatus: 'approved',
    };

    // Match jobs belonging to approved companies only
    const approvedCompanies = await Company.find({ approvalStatus: 'approved' })
      .select('_id name')
      .lean();
    const approvedCompanyIds = approvedCompanies.map((c) => c._id);
    filter.companyId = { $in: approvedCompanyIds };

    if (search && search.trim()) {
      const safe = new RegExp(escapeRegex(search.trim()), 'i');
      const matchingCompanyIds = approvedCompanies
        .filter((c) => safe.test(c.name))
        .map((c) => c._id);

      filter.$or = [
        { title: safe },
        { description: safe },
        { skills: safe },
        { location: safe },
        ...(matchingCompanyIds.length > 0
          ? [{ companyId: { $in: matchingCompanyIds } }]
          : []),
      ];
    }

    if (location && location.trim()) {
      filter.location = new RegExp(escapeRegex(location.trim()), 'i');
    }

    if (skills && skills.trim()) {
      const skillTokens = skills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => new RegExp(escapeRegex(s), 'i'));
      if (skillTokens.length > 0) {
        filter.skills = { $in: skillTokens };
      }
    }

    if (employmentType) {
      filter.employmentType = { $in: employmentType.split(',').filter(Boolean) };
    }

    if (workMode) {
      filter.workMode = { $in: workMode.split(',').filter(Boolean) };
    }

    if (experienceLevel) {
      filter.experienceLevel = { $in: experienceLevel.split(',').filter(Boolean) };
    }

    if (minSalary && !Number.isNaN(Number(minSalary))) {
      filter.$and = filter.$and || [];
      filter.$and.push({
        $or: [
          { salaryMax: { $gte: Number(minSalary) } },
          { salaryMin: { $gte: Number(minSalary) } },
        ],
      });
    }

    if (maxSalary && !Number.isNaN(Number(maxSalary))) {
      filter.$and = filter.$and || [];
      filter.$and.push({
        salaryMin: { $lte: Number(maxSalary) },
      });
    }

    const sortOptions = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      salary_high: { salaryMax: -1, salaryMin: -1, createdAt: -1 },
      deadline: { deadline: 1, createdAt: -1 },
      relevant: { applicantsCount: -1, createdAt: -1 },
    };
    const sortBy = sortOptions[sort] || sortOptions.newest;

    const parsedPage = Math.max(parseInt(page, 10) || 1, 1);
    const parsedLimit = Math.min(Math.max(parseInt(limit, 10) || 12, 1), 50);
    const skip = (parsedPage - 1) * parsedLimit;

    const [jobs, total] = await Promise.all([
      Job.find(filter)
        .populate('companyId', 'name logo location industry website companySize')
        .sort(sortBy)
        .skip(skip)
        .limit(parsedLimit)
        .lean(),
      Job.countDocuments(filter),
    ]);

    let savedIds = new Set();
    let appliedIds = new Set();

    if (req.user && req.user.role === 'jobseeker' && jobs.length > 0) {
      const jobIds = jobs.map((j) => j._id);
      const [savedRows, appRows] = await Promise.all([
        SavedJob.find({ userId: req.user._id, jobId: { $in: jobIds } })
          .select('jobId')
          .lean(),
        Application.find({ applicantId: req.user._id, jobId: { $in: jobIds } })
          .select('jobId status')
          .lean(),
      ]);
      savedIds = new Set(savedRows.map((s) => s.jobId.toString()));
      appliedIds = new Set(appRows.map((a) => a.jobId.toString()));
    }

    const enrichedJobs = jobs.map((job) => ({
      ...job,
      company: job.companyId,
      isSaved: savedIds.has(job._id.toString()),
      hasApplied: appliedIds.has(job._id.toString()),
    }));

    return res.status(200).json({
      success: true,
      message: 'Jobs retrieved successfully',
      data: {
        jobs: enrichedJobs,
        pagination: {
          total,
          page: parsedPage,
          limit: parsedLimit,
          totalPages: Math.max(Math.ceil(total / parsedLimit), 1),
        },
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Get single job details (public if approved+published; owner recruiter/admin can preview)
 * @route   GET /api/jobs/:id
 * @access  Public (optionalAuth)
 */
const getJobById = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id)
      .populate(
        'companyId',
        'name logo description website location industry companySize contactEmail approvalStatus'
      )
      .lean();

    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found.' });
    }

    const isOwner =
      req.user &&
      req.user.role === 'recruiter' &&
      job.recruiterId.toString() === req.user._id.toString();
    const isAdmin = req.user && req.user.role === 'admin';
    const isPubliclyVisible =
      job.status === 'published' &&
      job.approvalStatus === 'approved' &&
      job.companyId?.approvalStatus === 'approved';

    if (!isPubliclyVisible && !isOwner && !isAdmin) {
      return res.status(404).json({
        success: false,
        message: 'Job listing is not available.',
      });
    }

    let isSaved = false;
    let existingApplication = null;

    if (req.user && req.user.role === 'jobseeker') {
      const [saved, application] = await Promise.all([
        SavedJob.findOne({ userId: req.user._id, jobId: job._id }).lean(),
        Application.findOne({ applicantId: req.user._id, jobId: job._id })
          .select('_id status createdAt')
          .lean(),
      ]);
      isSaved = Boolean(saved);
      existingApplication = application || null;
    }

    return res.status(200).json({
      success: true,
      message: 'Job details retrieved successfully',
      data: {
        job: {
          ...job,
          company: job.companyId,
          isSaved,
          hasApplied: Boolean(existingApplication),
          existingApplication,
        },
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Create a new job vacancy (draft or published, pending admin approval)
 * @route   POST /api/jobs
 * @access  Private (recruiter)
 */
const createJob = async (req, res, next) => {
  try {
    const company = await Company.findOne({ recruiterId: req.user._id });
    if (!company) {
      return res.status(400).json({
        success: false,
        message: 'Please create your company profile before posting a job.',
      });
    }

    const salaryMin =
      req.body.salaryMin !== '' && req.body.salaryMin !== null && req.body.salaryMin !== undefined
        ? Number(req.body.salaryMin)
        : null;
    const salaryMax =
      req.body.salaryMax !== '' && req.body.salaryMax !== null && req.body.salaryMax !== undefined
        ? Number(req.body.salaryMax)
        : null;

    const job = await Job.create({
      companyId: company._id,
      recruiterId: req.user._id,
      title: req.body.title.trim(),
      description: req.body.description.trim(),
      responsibilities: cleanList(req.body.responsibilities),
      qualifications: cleanList(req.body.qualifications),
      skills: cleanList(req.body.skills),
      experienceRequired: String(req.body.experienceRequired || '0-1 years').trim(),
      experienceLevel: req.body.experienceLevel || 'Entry Level',
      salaryMin,
      salaryMax,
      salaryRange: formatSalaryRange(salaryMin, salaryMax, req.body.salaryRange),
      employmentType: req.body.employmentType || 'Full-time',
      workMode: req.body.workMode || 'On-site',
      location: req.body.location.trim(),
      vacancies: Number(req.body.vacancies) || 1,
      deadline: req.body.deadline ? new Date(req.body.deadline) : null,
      questions: cleanList(req.body.questions),
      status: req.body.status === 'published' ? 'published' : 'draft',
      approvalStatus: 'pending',
    });

    return res.status(201).json({
      success: true,
      message:
        job.status === 'published'
          ? 'Job submitted! It will appear publicly once approved by an admin.'
          : 'Job saved as draft.',
      data: { job },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Update a job owned by the recruiter (or admin)
 * @route   PUT /api/jobs/:id
 * @access  Private (recruiter, admin)
 */
const updateJob = async (req, res, next) => {
  try {
    const query =
      req.user.role === 'admin'
        ? { _id: req.params.id }
        : { _id: req.params.id, recruiterId: req.user._id };

    const job = await Job.findOne(query);
    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found or you do not have permission to edit it.',
      });
    }

    const simpleFields = [
      'title',
      'description',
      'experienceRequired',
      'experienceLevel',
      'employmentType',
      'workMode',
      'location',
      'status',
    ];
    for (const field of simpleFields) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        job[field] = req.body[field];
      }
    }

    if (Object.prototype.hasOwnProperty.call(req.body, 'responsibilities')) {
      job.responsibilities = cleanList(req.body.responsibilities);
    }
    if (Object.prototype.hasOwnProperty.call(req.body, 'qualifications')) {
      job.qualifications = cleanList(req.body.qualifications);
    }
    if (Object.prototype.hasOwnProperty.call(req.body, 'skills')) {
      job.skills = cleanList(req.body.skills);
    }
    if (Object.prototype.hasOwnProperty.call(req.body, 'questions')) {
      job.questions = cleanList(req.body.questions);
    }
    if (Object.prototype.hasOwnProperty.call(req.body, 'vacancies')) {
      job.vacancies = Number(req.body.vacancies) || 1;
    }
    if (Object.prototype.hasOwnProperty.call(req.body, 'deadline')) {
      job.deadline = req.body.deadline ? new Date(req.body.deadline) : null;
    }
    if (Object.prototype.hasOwnProperty.call(req.body, 'salaryMin')) {
      job.salaryMin =
        req.body.salaryMin === '' || req.body.salaryMin === null
          ? null
          : Number(req.body.salaryMin);
    }
    if (Object.prototype.hasOwnProperty.call(req.body, 'salaryMax')) {
      job.salaryMax =
        req.body.salaryMax === '' || req.body.salaryMax === null
          ? null
          : Number(req.body.salaryMax);
    }
    if (
      Object.prototype.hasOwnProperty.call(req.body, 'salaryRange') ||
      Object.prototype.hasOwnProperty.call(req.body, 'salaryMin') ||
      Object.prototype.hasOwnProperty.call(req.body, 'salaryMax')
    ) {
      job.salaryRange = formatSalaryRange(
        job.salaryMin,
        job.salaryMax,
        req.body.salaryRange
      );
    }

    // Resubmit rejected jobs when edited by recruiter
    if (req.user.role === 'recruiter' && job.approvalStatus === 'rejected') {
      job.approvalStatus = 'pending';
      job.rejectionReason = '';
    }

    await job.save();

    return res.status(200).json({
      success: true,
      message: 'Job updated successfully',
      data: { job },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Delete a job owned by the recruiter (or admin)
 * @route   DELETE /api/jobs/:id
 * @access  Private (recruiter, admin)
 */
const deleteJob = async (req, res, next) => {
  try {
    const query =
      req.user.role === 'admin'
        ? { _id: req.params.id }
        : { _id: req.params.id, recruiterId: req.user._id };

    const job = await Job.findOneAndDelete(query);
    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found or you do not have permission to delete it.',
      });
    }

    // Clean up saved references
    await SavedJob.deleteMany({ jobId: job._id });

    return res.status(200).json({
      success: true,
      message: 'Job deleted successfully',
      data: { _id: job._id },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getJobs,
  getJobById,
  createJob,
  updateJob,
  deleteJob,
  escapeRegex,
};
