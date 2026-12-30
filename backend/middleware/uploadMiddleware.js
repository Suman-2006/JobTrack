const multer = require('multer');

const IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const PDF_MIME_TYPES = new Set(['application/pdf']);

const MAX_IMAGE_SIZE = 2 * 1024 * 1024; // 2 MB
const MAX_RESUME_SIZE = 5 * 1024 * 1024; // 5 MB

const memoryStorage = multer.memoryStorage();

const createUploadError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

/**
 * Inspect file magic bytes to protect against MIME-type spoofing.
 */
const hasValidImageSignature = (buffer) => {
  if (!buffer || buffer.length < 12) return false;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return true;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return true;
  }
  // WebP: RIFF....WEBP
  const riff = buffer.subarray(0, 4).toString('ascii');
  const webp = buffer.subarray(8, 12).toString('ascii');
  return riff === 'RIFF' && webp === 'WEBP';
};

const hasValidPdfSignature = (buffer) => {
  if (!buffer || buffer.length < 5) return false;
  return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
};

const imageUpload = multer({
  storage: memoryStorage,
  limits: { fileSize: MAX_IMAGE_SIZE },
  fileFilter: (_req, file, cb) => {
    if (!IMAGE_MIME_TYPES.has(file.mimetype)) {
      return cb(
        createUploadError('Only JPEG, PNG, and WebP images are allowed.', 400)
      );
    }
    return cb(null, true);
  },
});

const resumeUpload = multer({
  storage: memoryStorage,
  limits: { fileSize: MAX_RESUME_SIZE },
  fileFilter: (_req, file, cb) => {
    const isPdfExt = /\.pdf$/i.test(file.originalname || '');
    if (!PDF_MIME_TYPES.has(file.mimetype) || !isPdfExt) {
      return cb(createUploadError('Only PDF resume files are allowed.', 400));
    }
    return cb(null, true);
  },
});

/**
 * Wrap a multer single-file middleware so size/type errors produce clean JSON 400s.
 */
const handleSingleUpload = (uploader, fieldName, validatorFn, invalidMsg) => {
  return (req, res, next) => {
    uploader.single(fieldName)(req, res, (err) => {
      if (err) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          const maxMb = fieldName === 'resume' ? 5 : 2;
          return res.status(400).json({
            success: false,
            message: `File is too large. Maximum allowed size is ${maxMb} MB.`,
          });
        }
        return res.status(err.statusCode || 400).json({
          success: false,
          message: err.message || 'File upload failed.',
        });
      }

      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: `Please select a file to upload (${fieldName}).`,
        });
      }

      if (validatorFn && !validatorFn(req.file.buffer)) {
        return res.status(400).json({
          success: false,
          message: invalidMsg,
        });
      }

      return next();
    });
  };
};

const uploadProfileImageMiddleware = handleSingleUpload(
  imageUpload,
  'image',
  hasValidImageSignature,
  'Invalid image file content. Upload a valid JPEG, PNG, or WebP image.'
);

const uploadCompanyLogoMiddleware = handleSingleUpload(
  imageUpload,
  'logo',
  hasValidImageSignature,
  'Invalid logo file content. Upload a valid JPEG, PNG, or WebP image.'
);

const uploadResumeMiddleware = handleSingleUpload(
  resumeUpload,
  'resume',
  hasValidPdfSignature,
  'Invalid PDF file content. Please upload a valid PDF resume.'
);

module.exports = {
  MAX_IMAGE_SIZE,
  MAX_RESUME_SIZE,
  hasValidImageSignature,
  hasValidPdfSignature,
  uploadProfileImageMiddleware,
  uploadCompanyLogoMiddleware,
  uploadResumeMiddleware,
};
