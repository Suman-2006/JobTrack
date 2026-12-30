const User = require('../models/User');
const {
  uploadImageBuffer,
  uploadPrivateResumeBuffer,
  deleteCloudinaryAsset,
  getSignedResumeUrl,
  fetchPrivateResumeBuffer,
} = require('../config/cloudinary');

const sanitizeDownloadFilename = (fileName = 'resume.pdf') => {
  const cleaned = String(fileName || 'resume.pdf')
    .replace(/[\r\n"]/g, '')
    .replace(/[^a-zA-Z0-9._\- ()]/g, '_')
    .trim();
  if (!cleaned) return 'resume.pdf';
  return /\.pdf$/i.test(cleaned) ? cleaned : `${cleaned}.pdf`;
};

const MAX_RESUMES_PER_USER = 5;

const normalizeUrl = (url = '') => {
  const trimmed = String(url || '').trim();
  if (!trimmed) return '';
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
};

const cleanStringArray = (items = []) =>
  Array.from(
    new Set(
      items
        .map((item) => String(item || '').trim())
        .filter(Boolean)
    )
  ).slice(0, 40);

/**
 * @desc    Get authenticated user's profile
 * @route   GET /api/users/profile
 * @access  Private
 */
const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    return res.status(200).json({
      success: true,
      message: 'Profile retrieved successfully',
      data: { user: user.toJSON() },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Update authenticated user's profile fields
 * @route   PUT /api/users/profile
 * @access  Private
 */
const updateProfile = async (req, res, next) => {
  try {
    const updates = {};
    const stringFields = [
      'name',
      'phone',
      'location',
      'headline',
      'careerObjective',
    ];

    for (const field of stringFields) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        updates[field] = String(req.body[field] || '').trim();
      }
    }

    if (Object.prototype.hasOwnProperty.call(req.body, 'linkedinUrl')) {
      updates.linkedinUrl = normalizeUrl(req.body.linkedinUrl);
    }
    if (Object.prototype.hasOwnProperty.call(req.body, 'githubUrl')) {
      updates.githubUrl = normalizeUrl(req.body.githubUrl);
    }
    if (Array.isArray(req.body.skills)) {
      updates.skills = cleanStringArray(req.body.skills);
    }
    if (Array.isArray(req.body.certifications)) {
      updates.certifications = cleanStringArray(req.body.certifications);
    }
    if (Array.isArray(req.body.education)) {
      updates.education = req.body.education
        .filter((e) => e && e.institution && e.degree)
        .map((e) => ({
          institution: String(e.institution).trim(),
          degree: String(e.degree).trim(),
          fieldOfStudy: String(e.fieldOfStudy || '').trim(),
          startYear: String(e.startYear || '').trim(),
          endYear: String(e.endYear || '').trim(),
          grade: String(e.grade || '').trim(),
        }));
    }
    if (Array.isArray(req.body.experience)) {
      updates.experience = req.body.experience
        .filter((e) => e && e.company && e.role)
        .map((e) => ({
          company: String(e.company).trim(),
          role: String(e.role).trim(),
          location: String(e.location || '').trim(),
          startDate: String(e.startDate || '').trim(),
          endDate: String(e.endDate || '').trim(),
          current: Boolean(e.current),
          description: String(e.description || '').trim(),
        }));
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: { user: user.toJSON() },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Change authenticated user's password after verifying current password
 * @route   PUT /api/users/change-password
 * @access  Private
 */
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect.',
      });
    }

    user.password = newPassword;
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Password changed successfully',
      data: {},
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Upload or replace profile picture in Cloudinary
 * @route   POST /api/users/profile-picture
 * @access  Private
 */
const uploadProfilePicture = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const previousPublicId = user.profilePicture?.publicId;
    const uploaded = await uploadImageBuffer(
      req.file.buffer,
      `jobtrack/avatars/${user._id}`,
      [{ width: 400, height: 400, crop: 'fill', gravity: 'face', quality: 'auto' }]
    );

    user.profilePicture = uploaded;
    await user.save({ validateBeforeSave: false });

    if (previousPublicId) {
      await deleteCloudinaryAsset(previousPublicId, 'image', 'upload');
    }

    return res.status(200).json({
      success: true,
      message: 'Profile picture updated successfully',
      data: { user: user.toJSON() },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Remove profile picture
 * @route   DELETE /api/users/profile-picture
 * @access  Private
 */
const removeProfilePicture = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const previousPublicId = user.profilePicture?.publicId;
    user.profilePicture = { url: '', publicId: '' };
    await user.save({ validateBeforeSave: false });

    if (previousPublicId) {
      await deleteCloudinaryAsset(previousPublicId, 'image', 'upload');
    }

    return res.status(200).json({
      success: true,
      message: 'Profile picture removed',
      data: { user: user.toJSON() },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Upload a PDF resume privately to Cloudinary
 * @route   POST /api/users/resume
 * @access  Private
 */
const uploadResume = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user.resumes.length >= MAX_RESUMES_PER_USER) {
      return res.status(400).json({
        success: false,
        message: `You can store up to ${MAX_RESUMES_PER_USER} resumes. Delete an older resume first.`,
      });
    }

    const uploaded = await uploadPrivateResumeBuffer(
      req.file.buffer,
      user._id.toString(),
      req.file.originalname
    );

    const makeDefault =
      user.resumes.length === 0 || req.body.isDefault === 'true';

    if (makeDefault) {
      user.resumes.forEach((r) => {
        r.isDefault = false;
      });
    }

    user.resumes.push({
      fileName: req.file.originalname.slice(0, 200),
      publicId: uploaded.publicId,
      resourceType: uploaded.resourceType,
      deliveryType: uploaded.deliveryType,
      size: uploaded.size,
      isDefault: makeDefault,
      uploadedAt: new Date(),
    });

    await user.save({ validateBeforeSave: false });

    return res.status(201).json({
      success: true,
      message: 'Resume uploaded successfully',
      data: { user: user.toJSON() },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Replace an existing PDF resume with a new file in Cloudinary
 * @route   PUT /api/users/resume/:resumeId
 * @access  Private
 */
const replaceResume = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const target = user.resumes.id(req.params.resumeId);
    if (!target) {
      return res.status(404).json({ success: false, message: 'Resume not found' });
    }

    const previousPublicId = target.publicId;
    const previousResourceType = target.resourceType || 'raw';
    const previousDeliveryType = target.deliveryType || 'authenticated';

    const uploaded = await uploadPrivateResumeBuffer(
      req.file.buffer,
      user._id.toString(),
      req.file.originalname
    );

    target.fileName = req.file.originalname.slice(0, 200);
    target.publicId = uploaded.publicId;
    target.resourceType = uploaded.resourceType;
    target.deliveryType = uploaded.deliveryType;
    target.size = uploaded.size;
    target.uploadedAt = new Date();

    await user.save({ validateBeforeSave: false });

    if (previousPublicId) {
      await deleteCloudinaryAsset(
        previousPublicId,
        previousResourceType,
        previousDeliveryType
      );
    }

    return res.status(200).json({
      success: true,
      message: 'Resume replaced successfully',
      data: { user: user.toJSON() },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Set a resume as the default resume
 * @route   PUT /api/users/resume/:resumeId/default
 * @access  Private
 */
const setDefaultResume = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    const target = user.resumes.id(req.params.resumeId);
    if (!target) {
      return res.status(404).json({ success: false, message: 'Resume not found' });
    }

    user.resumes.forEach((r) => {
      r.isDefault = r._id.toString() === req.params.resumeId;
    });
    await user.save({ validateBeforeSave: false });

    return res.status(200).json({
      success: true,
      message: 'Default resume updated',
      data: { user: user.toJSON() },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Preview or download the authenticated user's own resume.
 *          When `?stream=true`, proxies the PDF bytes securely with proper headers
 *          so Cloudinary credentials/URLs are never exposed to the browser.
 * @route   GET /api/users/resume/:resumeId/url
 * @access  Private
 */
const getMyResumeUrl = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user || !user.resumes || user.resumes.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No resume uploaded yet. Please upload a PDF resume first.',
      });
    }

    const target = user.resumes.id(req.params.resumeId);
    if (!target) {
      return res.status(404).json({ success: false, message: 'Resume not found' });
    }

    const attachment = req.query.download === 'true';

    if (req.query.stream === 'true') {
      const pdfBuffer = await fetchPrivateResumeBuffer(target.publicId, {
        resourceType: target.resourceType || 'raw',
        deliveryType: target.deliveryType || 'authenticated',
        expiresInSeconds: 300,
      });
      const safeName = sanitizeDownloadFilename(target.fileName);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `${attachment ? 'attachment' : 'inline'}; filename="${safeName}"`
      );
      res.setHeader('Content-Length', pdfBuffer.length);
      res.setHeader('Cache-Control', 'private, no-store, max-age=0');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      return res.status(200).send(pdfBuffer);
    }

    const url = getSignedResumeUrl(target.publicId, {
      resourceType: target.resourceType || 'raw',
      deliveryType: target.deliveryType || 'authenticated',
      expiresInSeconds: 300,
      attachment,
    });

    return res.status(200).json({
      success: true,
      message: 'Signed resume URL generated',
      data: { url, fileName: target.fileName, expiresInSeconds: 300 },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Delete a resume (by :resumeId or default/only resume on DELETE /api/users/resume)
 * @route   DELETE /api/users/resume/:resumeId  |  DELETE /api/users/resume
 * @access  Private
 */
const deleteResume = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    const targetId = req.params.resumeId || req.query.resumeId;
    let target = null;

    if (targetId) {
      target = user.resumes.id(targetId);
    } else {
      target = user.resumes.find((r) => r.isDefault) || user.resumes[0];
    }

    if (!target) {
      return res.status(404).json({ success: false, message: 'Resume not found' });
    }

    const { publicId, resourceType, deliveryType, isDefault } = target;
    target.deleteOne();

    if (isDefault && user.resumes.length > 0) {
      user.resumes[0].isDefault = true;
    }

    await user.save({ validateBeforeSave: false });
    await deleteCloudinaryAsset(
      publicId,
      resourceType || 'raw',
      deliveryType || 'authenticated'
    );

    return res.status(200).json({
      success: true,
      message: 'Resume deleted successfully',
      data: { user: user.toJSON() },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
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
};
