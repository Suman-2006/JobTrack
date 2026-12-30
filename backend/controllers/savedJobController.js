const SavedJob = require('../models/SavedJob');
const Job = require('../models/Job');
const Application = require('../models/Application');

/**
 * @desc    Get saved jobs for the logged-in job seeker
 * @route   GET /api/saved-jobs
 * @access  Private (jobseeker)
 */
const getSavedJobs = async (req, res, next) => {
  try {
    const saved = await SavedJob.find({ userId: req.user._id })
      .populate({
        path: 'jobId',
        populate: {
          path: 'companyId',
          select: 'name logo location industry',
        },
      })
      .sort({ createdAt: -1 })
      .lean();

    const validSaved = saved.filter((item) => item.jobId);
    const jobIds = validSaved.map((item) => item.jobId._id);
    const applications = await Application.find({
      applicantId: req.user._id,
      jobId: { $in: jobIds },
    })
      .select('jobId status')
      .lean();
    const appliedSet = new Set(applications.map((a) => a.jobId.toString()));

    const items = validSaved.map((item) => ({
      _id: item._id,
      savedAt: item.createdAt,
      job: {
        ...item.jobId,
        company: item.jobId.companyId,
        isSaved: true,
        hasApplied: appliedSet.has(item.jobId._id.toString()),
      },
    }));

    return res.status(200).json({
      success: true,
      message: 'Saved jobs retrieved successfully',
      data: { savedJobs: items },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Save a job for later
 * @route   POST /api/saved-jobs/:jobId
 * @access  Private (jobseeker)
 */
const saveJob = async (req, res, next) => {
  try {
    const job = await Job.findOne({
      _id: req.params.jobId,
      status: 'published',
      approvalStatus: 'approved',
    });

    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job listing not found.',
      });
    }

    const existing = await SavedJob.findOne({
      userId: req.user._id,
      jobId: job._id,
    });
    if (existing) {
      return res.status(200).json({
        success: true,
        message: 'Job is already saved.',
        data: { savedJob: existing },
      });
    }

    const savedJob = await SavedJob.create({
      userId: req.user._id,
      jobId: job._id,
    });

    return res.status(201).json({
      success: true,
      message: 'Job saved to your list.',
      data: { savedJob },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Remove a job from saved list
 * @route   DELETE /api/saved-jobs/:jobId
 * @access  Private (jobseeker)
 */
const removeSavedJob = async (req, res, next) => {
  try {
    await SavedJob.findOneAndDelete({
      userId: req.user._id,
      jobId: req.params.jobId,
    });

    return res.status(200).json({
      success: true,
      message: 'Job removed from saved list.',
      data: {},
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getSavedJobs,
  saveJob,
  removeSavedJob,
};
