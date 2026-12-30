const express = require('express');
const {
  applyForJob,
  getMyApplications,
  getJobSeekerDashboard,
  getApplicationById,
  getApplicationResumeUrl,
  withdrawApplication,
  getApplicationsByJob,
} = require('../controllers/applicationController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const {
  applyJobValidator,
  objectIdValidator,
} = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

// Static routes before dynamic /:id
router.get('/my-applications', authorizeRoles('jobseeker'), getMyApplications);
router.get('/stats/dashboard', authorizeRoles('jobseeker'), getJobSeekerDashboard);
router.get(
  '/job/:jobId',
  authorizeRoles('recruiter', 'admin'),
  objectIdValidator('jobId'),
  getApplicationsByJob
);

router.post('/', authorizeRoles('jobseeker'), applyJobValidator, applyForJob);

router.get('/:id', objectIdValidator('id'), getApplicationById);
router.get('/:id/resume', objectIdValidator('id'), getApplicationResumeUrl);
router.put(
  '/:id/withdraw',
  authorizeRoles('jobseeker'),
  objectIdValidator('id'),
  withdrawApplication
);

module.exports = router;
