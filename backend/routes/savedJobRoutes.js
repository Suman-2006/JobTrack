const express = require('express');
const {
  getSavedJobs,
  saveJob,
  removeSavedJob,
} = require('../controllers/savedJobController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { objectIdValidator } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect, authorizeRoles('jobseeker'));

router.get('/', getSavedJobs);
router.post('/:jobId', objectIdValidator('jobId'), saveJob);
router.delete('/:jobId', objectIdValidator('jobId'), removeSavedJob);

module.exports = router;
