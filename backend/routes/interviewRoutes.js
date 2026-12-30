const express = require('express');
const {
  scheduleInterview,
  getMyInterviews,
  updateInterview,
  deleteInterview,
} = require('../controllers/interviewController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const {
  interviewCreateValidator,
  interviewUpdateValidator,
  objectIdValidator,
} = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.get('/my-interviews', authorizeRoles('jobseeker', 'recruiter'), getMyInterviews);
router.post('/', authorizeRoles('recruiter'), interviewCreateValidator, scheduleInterview);
router.put(
  '/:id',
  authorizeRoles('recruiter'),
  objectIdValidator('id'),
  interviewUpdateValidator,
  updateInterview
);
router.delete(
  '/:id',
  authorizeRoles('recruiter', 'admin'),
  objectIdValidator('id'),
  deleteInterview
);

module.exports = router;
