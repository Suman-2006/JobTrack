const express = require('express');
const {
  getJobs,
  getJobById,
  createJob,
  updateJob,
  deleteJob,
} = require('../controllers/jobController');
const {
  protect,
  optionalAuth,
  authorizeRoles,
} = require('../middleware/authMiddleware');
const {
  jobCreateValidator,
  jobUpdateValidator,
  objectIdValidator,
} = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/', optionalAuth, getJobs);
router.get('/:id', optionalAuth, objectIdValidator('id'), getJobById);
router.post('/', protect, authorizeRoles('recruiter'), jobCreateValidator, createJob);
router.put(
  '/:id',
  protect,
  authorizeRoles('recruiter', 'admin'),
  objectIdValidator('id'),
  jobUpdateValidator,
  updateJob
);
router.delete(
  '/:id',
  protect,
  authorizeRoles('recruiter', 'admin'),
  objectIdValidator('id'),
  deleteJob
);

module.exports = router;
