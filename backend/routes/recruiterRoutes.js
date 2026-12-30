const express = require('express');
const {
  getRecruiterDashboard,
  getRecruiterJobs,
  getRecruiterApplicants,
  updateApplicationStatus,
} = require('../controllers/recruiterController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const {
  applicationStatusValidator,
  objectIdValidator,
} = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect, authorizeRoles('recruiter'));

router.get('/dashboard', getRecruiterDashboard);
router.get('/jobs', getRecruiterJobs);
router.get('/applicants', getRecruiterApplicants);
router.put(
  '/applications/:id/status',
  objectIdValidator('id'),
  applicationStatusValidator,
  updateApplicationStatus
);

module.exports = router;
