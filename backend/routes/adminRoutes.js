const express = require('express');
const {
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
} = require('../controllers/adminController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const {
  adminUserStatusValidator,
  adminApprovalValidator,
  objectIdValidator,
} = require('../middleware/validateMiddleware');

const router = express.Router();

// Every admin route requires server-side admin role verification
router.use(protect, authorizeRoles('admin'));

router.get('/dashboard', getAdminDashboard);
router.get('/users', getUsers);
router.put('/users/:id/status', objectIdValidator('id'), adminUserStatusValidator, updateUserStatus);
router.get('/recruiters', getRecruiters);
router.get('/companies', getCompanies);
router.put(
  '/companies/:id/approve',
  objectIdValidator('id'),
  adminApprovalValidator,
  updateCompanyApproval
);
router.get('/jobs', getAllJobs);
router.put(
  '/jobs/:id/approve',
  objectIdValidator('id'),
  adminApprovalValidator,
  updateJobApproval
);
router.get('/applications', getAllApplications);
router.put(
  '/applications/:id/verify',
  objectIdValidator('id'),
  verifyApplication
);

module.exports = router;
