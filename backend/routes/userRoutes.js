const express = require('express');
const {
  getProfile,
  updateProfile,
  changePassword,
  uploadProfilePicture,
  removeProfilePicture,
  uploadResume,
  replaceResume,
  setDefaultResume,
  getMyResumeUrl,
  deleteResume,
} = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');
const {
  updateProfileValidator,
  changePasswordValidator,
  objectIdValidator,
} = require('../middleware/validateMiddleware');
const {
  uploadProfileImageMiddleware,
  uploadResumeMiddleware,
} = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(protect);

router.get('/profile', getProfile);
router.put('/profile', updateProfileValidator, updateProfile);
router.put('/change-password', changePasswordValidator, changePassword);

router.post('/profile-picture', uploadProfileImageMiddleware, uploadProfilePicture);
router.delete('/profile-picture', removeProfilePicture);

router.post('/resume', uploadResumeMiddleware, uploadResume);
router.put(
  '/resume/:resumeId',
  objectIdValidator('resumeId'),
  uploadResumeMiddleware,
  replaceResume
);
router.delete('/resume', deleteResume);
router.put('/resume/:resumeId/default', objectIdValidator('resumeId'), setDefaultResume);
router.get('/resume/:resumeId/url', objectIdValidator('resumeId'), getMyResumeUrl);
router.delete('/resume/:resumeId', objectIdValidator('resumeId'), deleteResume);

module.exports = router;
