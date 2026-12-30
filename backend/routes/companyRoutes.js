const express = require('express');
const {
  getMyCompany,
  upsertMyCompany,
  uploadCompanyLogo,
  getCompanyById,
} = require('../controllers/companyController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const {
  companyValidator,
  objectIdValidator,
} = require('../middleware/validateMiddleware');
const { uploadCompanyLogoMiddleware } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.get('/me', protect, authorizeRoles('recruiter'), getMyCompany);
router.put('/me', protect, authorizeRoles('recruiter'), companyValidator, upsertMyCompany);
router.post('/', protect, authorizeRoles('recruiter'), companyValidator, upsertMyCompany);
router.post(
  '/me/logo',
  protect,
  authorizeRoles('recruiter'),
  uploadCompanyLogoMiddleware,
  uploadCompanyLogo
);
router.get('/:id', objectIdValidator('id'), getCompanyById);

module.exports = router;
