const path = require('path');
const dotenv = require('dotenv');
const { v2: cloudinary } = require('cloudinary');

// Ensure backend/.env is loaded even if this module is required outside server.js
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const PLACEHOLDER_VALUES = new Set([
  'your_cloudinary_cloud_name',
  'your_cloudinary_api_key',
  'your_cloudinary_api_secret',
]);

const getMissingCloudinaryKeys = () => {
  const keys = [
    'CLOUDINARY_CLOUD_NAME',
    'CLOUDINARY_API_KEY',
    'CLOUDINARY_API_SECRET',
  ];

  return keys.filter((key) => {
    const val = (process.env[key] || '').trim();
    return !val || PLACEHOLDER_VALUES.has(val);
  });
};

const isCloudinaryConfigured = () => getMissingCloudinaryKeys().length === 0;

/**
 * Configure Cloudinary safely using current environment variables.
 * Never throws during module import so the server keeps running without credentials.
 */
const ensureConfigured = () => {
  const missing = getMissingCloudinaryKeys();
  if (missing.length > 0) {
    const err = new Error(
      `Cloudinary is not configured. Missing in backend/.env: ${missing.join(
        ', '
      )}. Add your credentials and restart the backend server to enable file uploads.`
    );
    err.statusCode = 503;
    throw err;
  }

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME.trim(),
    api_key: process.env.CLOUDINARY_API_KEY.trim(),
    api_secret: process.env.CLOUDINARY_API_SECRET.trim(),
    secure: true,
  });
};

// Configure eagerly at module load when credentials are present
if (isCloudinaryConfigured()) {
  try {
    ensureConfigured();
  } catch {
    // Handled gracefully per-request
  }
}

/**
 * Upload a public image buffer (profile picture or company logo) to Cloudinary.
 */
const uploadImageBuffer = (buffer, folder = 'jobtrack/images', transformation = []) => {
  ensureConfigured();

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        type: 'upload',
        transformation,
      },
      (error, result) => {
        if (error) return reject(error);
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );

    uploadStream.end(buffer);
  });
};

/**
 * Upload a private PDF resume buffer to Cloudinary using authenticated delivery
 * so the resume URL is never publicly accessible without a server-generated signature.
 */
const uploadPrivateResumeBuffer = (buffer, userId, originalName = 'resume.pdf') => {
  ensureConfigured();

  const sanitizedBase = originalName
    .replace(/\.pdf$/i, '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 60);

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: `jobtrack/resumes/${userId}`,
        public_id: `${sanitizedBase || 'resume'}_${Date.now()}.pdf`,
        resource_type: 'raw',
        type: 'authenticated',
      },
      (error, result) => {
        if (error) return reject(error);
        return resolve({
          publicId: result.public_id,
          resourceType: result.resource_type || 'raw',
          deliveryType: result.type || 'authenticated',
          size: result.bytes || buffer.length,
        });
      }
    );

    uploadStream.end(buffer);
  });
};

/**
 * Delete an asset from Cloudinary gracefully (ignores missing assets).
 */
const deleteCloudinaryAsset = async (
  publicId,
  resourceType = 'image',
  deliveryType = 'upload'
) => {
  if (!publicId || !isCloudinaryConfigured()) return null;
  ensureConfigured();

  try {
    return await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType,
      type: deliveryType,
      invalidate: true,
    });
  } catch (error) {
    console.warn(`Cloudinary cleanup warning (${publicId}): ${error.message}`);
    return null;
  }
};

/**
 * Generate a short-lived private download URL for an authenticated Cloudinary asset.
 * For `raw` resources (PDFs uploaded with .pdf in public_id), uses Cloudinary's
 * official private_download_url API so private/authenticated delivery succeeds
 * without invalid `fl_attachment` flags.
 */
const getSignedResumeUrl = (
  publicId,
  {
    resourceType = 'raw',
    deliveryType = 'authenticated',
    expiresInSeconds = 300,
    attachment = false,
  } = {}
) => {
  ensureConfigured();

  const expiresAt = Math.floor(Date.now() / 1000) + expiresInSeconds;

  if (resourceType === 'raw') {
    return cloudinary.utils.private_download_url(publicId, '', {
      resource_type: 'raw',
      type: deliveryType,
      expires_at: expiresAt,
      attachment: Boolean(attachment),
    });
  }

  return cloudinary.url(publicId, {
    resource_type: resourceType,
    type: deliveryType,
    sign_url: true,
    secure: true,
    expires_at: expiresAt,
  });
};

/**
 * Check whether a buffer begins with the PDF magic header (%PDF-).
 */
const isPdfBuffer = (buffer) =>
  Boolean(buffer) &&
  buffer.length >= 5 &&
  buffer.subarray(0, 5).toString('ascii') === '%PDF-';

/**
 * Retrieve private PDF bytes from Cloudinary on the server so Cloudinary API keys
 * and private URLs are never exposed to the browser.
 * Tries private_download_url first, then falls back to a signed delivery URL if needed.
 */
const fetchPrivateResumeBuffer = async (
  publicId,
  {
    resourceType = 'raw',
    deliveryType = 'authenticated',
    expiresInSeconds = 300,
  } = {}
) => {
  ensureConfigured();

  if (!publicId) {
    const err = new Error('Resume file reference is missing.');
    err.statusCode = 404;
    throw err;
  }

  const candidateUrls = [
    getSignedResumeUrl(publicId, {
      resourceType,
      deliveryType,
      expiresInSeconds,
      attachment: false,
    }),
    cloudinary.url(publicId, {
      resource_type: resourceType,
      type: deliveryType,
      sign_url: true,
      secure: true,
    }),
  ];

  let lastStatus = null;
  let lastDetail = '';

  for (const candidateUrl of candidateUrls) {
    try {
      const response = await fetch(candidateUrl, {
        method: 'GET',
        redirect: 'follow',
      });

      if (!response.ok) {
        lastStatus = response.status;
        lastDetail = response.headers.get('x-cld-error') || response.statusText || '';
        continue;
      }

      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      if (!isPdfBuffer(buffer)) {
        lastStatus = 502;
        lastDetail = 'Retrieved file is not a valid PDF document.';
        continue;
      }

      return buffer;
    } catch (fetchErr) {
      lastDetail = fetchErr.message || 'Network error while fetching resume.';
    }
  }

  const error = new Error(
    lastStatus === 404
      ? 'Resume file was not found in cloud storage. Please re-upload your resume.'
      : lastStatus === 401 || lastStatus === 403
      ? 'Cloud storage denied access to the private resume. Check your Cloudinary API credentials and asset delivery settings.'
      : `Unable to retrieve resume PDF${lastDetail ? ` (${lastDetail})` : ''}.`
  );
  error.statusCode = lastStatus === 404 ? 404 : 502;
  throw error;
};

module.exports = {
  cloudinary,
  isCloudinaryConfigured,
  getMissingCloudinaryKeys,
  uploadImageBuffer,
  uploadPrivateResumeBuffer,
  deleteCloudinaryAsset,
  getSignedResumeUrl,
  fetchPrivateResumeBuffer,
  isPdfBuffer,
};
