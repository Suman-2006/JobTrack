const Interview = require('../models/Interview');
const Application = require('../models/Application');
const { createNotification } = require('../utils/notifications');

/**
 * @desc    Schedule a new interview for an applicant (updates application timeline too)
 * @route   POST /api/interviews
 * @access  Private (recruiter)
 */
const scheduleInterview = async (req, res, next) => {
  try {
    const {
      applicationId,
      scheduledAt,
      durationMinutes = 45,
      mode,
      locationOrLink,
      round,
      instructions,
      message,
    } = req.body;

    const application = await Application.findOne({
      _id: applicationId,
      recruiterId: req.user._id,
    })
      .populate('jobId', 'title')
      .populate('companyId', 'name');

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found or you do not have permission to schedule interviews for it.',
      });
    }

    if (application.verificationStatus !== 'verified') {
      return res.status(403).json({
        success: false,
        message:
          'You can schedule an interview only after this application is verified by an admin.',
      });
    }

    if (application.status === 'Withdrawn') {
      return res.status(400).json({
        success: false,
        message: 'Cannot schedule an interview for a withdrawn application.',
      });
    }

    const interview = await Interview.create({
      applicationId: application._id,
      jobId: application.jobId._id,
      companyId: application.companyId._id,
      recruiterId: req.user._id,
      applicantId: application.applicantId,
      scheduledAt: new Date(scheduledAt),
      durationMinutes: Number(durationMinutes) || 45,
      mode,
      locationOrLink: locationOrLink.trim(),
      round: String(round || 'Technical Interview').trim(),
      instructions: String(instructions || '').trim(),
      message: String(message || '').trim(),
      status: 'Scheduled',
    });

    application.status = 'Interview Scheduled';
    application.statusHistory.push({
      status: 'Interview Scheduled',
      note: `${interview.round} scheduled (${interview.mode})`,
      changedBy: req.user._id,
      timestamp: new Date(),
    });
    await application.save();

    await createNotification({
      userId: application.applicantId,
      type: 'interview_scheduled',
      title: 'Interview scheduled',
      message: `${application.companyId.name} scheduled a ${interview.round} for ${application.jobId.title}.`,
      link: '/interviews',
    });

    return res.status(201).json({
      success: true,
      message: 'Interview scheduled and applicant notified.',
      data: { interview },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Get interviews belonging to the logged-in user (jobseeker or recruiter)
 * @route   GET /api/interviews/my-interviews
 * @access  Private (jobseeker, recruiter)
 */
const getMyInterviews = async (req, res, next) => {
  try {
    const filter =
      req.user.role === 'recruiter'
        ? { recruiterId: req.user._id }
        : { applicantId: req.user._id };

    if (req.query.status) {
      filter.status = req.query.status;
    }

    const interviews = await Interview.find(filter)
      .populate('jobId', 'title location employmentType workMode')
      .populate('companyId', 'name logo')
      .populate('applicantId', 'name email phone profilePicture headline')
      .sort({ scheduledAt: 1 })
      .lean();

    const formatted = interviews.map((item) => ({
      ...item,
      job: item.jobId,
      company: item.companyId,
      applicant: item.applicantId,
    }));

    return res.status(200).json({
      success: true,
      message: 'Interviews retrieved successfully',
      data: { interviews: formatted },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Reschedule, update, add feedback, complete, or cancel an interview
 * @route   PUT /api/interviews/:id
 * @access  Private (recruiter)
 */
const updateInterview = async (req, res, next) => {
  try {
    const interview = await Interview.findOne({
      _id: req.params.id,
      recruiterId: req.user._id,
    })
      .populate('jobId', 'title')
      .populate('companyId', 'name');

    if (!interview) {
      return res.status(404).json({
        success: false,
        message: 'Interview not found or you do not have permission to edit it.',
      });
    }

    const previousScheduled = interview.scheduledAt?.getTime();
    const previousStatus = interview.status;

    const editable = [
      'durationMinutes',
      'mode',
      'locationOrLink',
      'round',
      'instructions',
      'message',
      'status',
      'feedback',
    ];

    for (const field of editable) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        interview[field] = req.body[field];
      }
    }

    if (req.body.scheduledAt) {
      const nextDate = new Date(req.body.scheduledAt);
      interview.scheduledAt = nextDate;
      if (
        nextDate.getTime() !== previousScheduled &&
        !req.body.status &&
        interview.status === 'Scheduled'
      ) {
        interview.status = 'Rescheduled';
      }
    }

    await interview.save();

    // Sync application timeline when interview is completed or rescheduled/cancelled
    const application = await Application.findById(interview.applicationId);
    if (application) {
      if (interview.status === 'Completed' && previousStatus !== 'Completed') {
        application.status = 'Interview Completed';
        application.statusHistory.push({
          status: 'Interview Completed',
          note: `${interview.round} completed`,
          changedBy: req.user._id,
          timestamp: new Date(),
        });
        if (interview.feedback) {
          application.recruiterFeedback = interview.feedback;
        }
        await application.save();

        await createNotification({
          userId: interview.applicantId,
          type: 'interview_completed',
          title: 'Interview completed',
          message: `Your ${interview.round} for ${interview.jobId.title} at ${interview.companyId.name} has been marked completed.`,
          link: `/my-applications/${application._id}`,
        });
      } else if (
        interview.status === 'Rescheduled' &&
        (previousStatus !== 'Rescheduled' ||
          interview.scheduledAt.getTime() !== previousScheduled)
      ) {
        await createNotification({
          userId: interview.applicantId,
          type: 'interview_rescheduled',
          title: 'Interview rescheduled',
          message: `${interview.companyId.name} rescheduled your ${interview.round} for ${interview.jobId.title}.`,
          link: '/interviews',
        });
      } else if (
        interview.status === 'Cancelled' &&
        previousStatus !== 'Cancelled'
      ) {
        application.statusHistory.push({
          status: application.status,
          note: `${interview.round} cancelled`,
          changedBy: req.user._id,
          timestamp: new Date(),
        });
        await application.save();

        await createNotification({
          userId: interview.applicantId,
          type: 'interview_cancelled',
          title: 'Interview cancelled',
          message: `${interview.companyId.name} cancelled your ${interview.round} for ${interview.jobId.title}.`,
          link: '/interviews',
        });
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Interview updated successfully.',
      data: { interview },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Cancel and delete an interview record
 * @route   DELETE /api/interviews/:id
 * @access  Private (recruiter, admin)
 */
const deleteInterview = async (req, res, next) => {
  try {
    const query =
      req.user.role === 'admin'
        ? { _id: req.params.id }
        : { _id: req.params.id, recruiterId: req.user._id };

    const interview = await Interview.findOneAndDelete(query)
      .populate('jobId', 'title')
      .populate('companyId', 'name');

    if (!interview) {
      return res.status(404).json({
        success: false,
        message: 'Interview not found.',
      });
    }

    await createNotification({
      userId: interview.applicantId,
      type: 'interview_cancelled',
      title: 'Interview cancelled',
      message: `Your ${interview.round} for ${interview.jobId?.title || 'a job'} at ${
        interview.companyId?.name || 'the company'
      } has been cancelled.`,
      link: '/interviews',
    });

    return res.status(200).json({
      success: true,
      message: 'Interview cancelled and removed.',
      data: { _id: interview._id },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  scheduleInterview,
  getMyInterviews,
  updateInterview,
  deleteInterview,
};
