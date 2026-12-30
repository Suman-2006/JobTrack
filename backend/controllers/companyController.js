const Company = require('../models/Company');
const {
  uploadImageBuffer,
  deleteCloudinaryAsset,
} = require('../config/cloudinary');

const normalizeUrl = (url = '') => {
  const trimmed = String(url || '').trim();
  if (!trimmed) return '';
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
};

/**
 * @desc    Get logged-in recruiter's company profile
 * @route   GET /api/companies/me
 * @access  Private (recruiter)
 */
const getMyCompany = async (req, res, next) => {
  try {
    const company = await Company.findOne({ recruiterId: req.user._id });
    return res.status(200).json({
      success: true,
      message: company ? 'Company profile retrieved' : 'No company profile yet',
      data: { company },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Create or update the logged-in recruiter's company profile
 * @route   PUT /api/companies/me  |  POST /api/companies
 * @access  Private (recruiter)
 */
const upsertMyCompany = async (req, res, next) => {
  try {
    const payload = {
      name: String(req.body.name || '').trim(),
      description: String(req.body.description || '').trim(),
      website: normalizeUrl(req.body.website),
      location: String(req.body.location || '').trim(),
      industry: String(req.body.industry || '').trim(),
      companySize: String(req.body.companySize || '').trim(),
      contactEmail: String(req.body.contactEmail || '').trim().toLowerCase(),
      contactPhone: String(req.body.contactPhone || '').trim(),
    };

    let company = await Company.findOne({ recruiterId: req.user._id });

    if (!company) {
      company = await Company.create({
        ...payload,
        recruiterId: req.user._id,
        approvalStatus: 'pending',
      });

      return res.status(201).json({
        success: true,
        message: 'Company profile created and submitted for admin approval.',
        data: { company },
      });
    }

    Object.assign(company, payload);
    // Resubmit rejected profiles for review after edits
    if (company.approvalStatus === 'rejected') {
      company.approvalStatus = 'pending';
      company.rejectionReason = '';
    }
    await company.save();

    return res.status(200).json({
      success: true,
      message: 'Company profile updated successfully.',
      data: { company },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Upload or replace company logo via Cloudinary
 * @route   POST /api/companies/me/logo
 * @access  Private (recruiter)
 */
const uploadCompanyLogo = async (req, res, next) => {
  try {
    const company = await Company.findOne({ recruiterId: req.user._id });
    if (!company) {
      return res.status(400).json({
        success: false,
        message: 'Please save your company profile before uploading a logo.',
      });
    }

    const previousPublicId = company.logo?.publicId;
    const uploaded = await uploadImageBuffer(
      req.file.buffer,
      `jobtrack/companies/${company._id}`,
      [{ width: 320, height: 320, crop: 'fit', quality: 'auto' }]
    );

    company.logo = uploaded;
    await company.save();

    if (previousPublicId) {
      await deleteCloudinaryAsset(previousPublicId, 'image', 'upload');
    }

    return res.status(200).json({
      success: true,
      message: 'Company logo uploaded successfully.',
      data: { company },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Get public details of an approved company
 * @route   GET /api/companies/:id
 * @access  Public
 */
const getCompanyById = async (req, res, next) => {
  try {
    const company = await Company.findOne({
      _id: req.params.id,
      approvalStatus: 'approved',
    }).select('-rejectionReason');

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Company not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Company retrieved successfully',
      data: { company },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getMyCompany,
  upsertMyCompany,
  uploadCompanyLogo,
  getCompanyById,
};
