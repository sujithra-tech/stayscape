const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const AppError = require('../utils/AppError');
const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
]);

const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');

const ensureUploadsDir = () => {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
};

/**
 * Validates actual image magic bytes so spoofed MIME headers are rejected.
 */
function hasValidImageSignature(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return false;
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
  // WEBP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return true;
  }
  // AVIF / ISO BMFF: ....ftypavif or ....ftypavis
  if (buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
    const brand = buffer.subarray(8, 12).toString('ascii');
    if (brand === 'avif' || brand === 'avis' || brand === 'mif1') return true;
  }
  return false;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
    files: 8,
  },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return cb(
        new AppError(
          'Unsupported file type. Only JPEG, PNG, WEBP, and AVIF images are allowed.',
          400
        )
      );
    }
    cb(null, true);
  },
});

const uploadBufferToCloudinary = (fileBuffer) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'stayscape/properties',
        resource_type: 'image',
        transformation: [
          { width: 1600, crop: 'limit' },
          { quality: 'auto', fetch_format: 'auto' },
        ],
      },
      (error, result) => {
        if (error) return reject(new AppError(`Image upload failed: ${error.message}`, 502));
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );
    stream.end(fileBuffer);
  });

const saveBufferLocally = async (file) => {
  ensureUploadsDir();
  const extMap = {
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'image/avif': '.avif',
  };
  const ext = extMap[file.mimetype] || '.jpg';
  const filename = `prop-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
  const fullPath = path.join(UPLOADS_DIR, filename);
  await fs.promises.writeFile(fullPath, file.buffer);
  return {
    url: `/uploads/${filename}`,
    publicId: `local:${filename}`,
  };
};

const deleteImageFromStorage = async (publicId) => {
  if (!publicId) return;
  if (publicId.startsWith('local:')) {
    const filename = path.basename(publicId.replace('local:', ''));
    const fullPath = path.join(UPLOADS_DIR, filename);
    if (fs.existsSync(fullPath)) {
      await fs.promises.unlink(fullPath).catch(() => {});
    }
    return;
  }
  if (isCloudinaryConfigured()) {
    await cloudinary.uploader.destroy(publicId).catch(() => {});
  }
};

const uploadImagesToStorage = async (files = []) => {
  if (!files || files.length === 0) return [];

  for (const file of files) {
    if (!hasValidImageSignature(file.buffer)) {
      throw new AppError(
        `File "${file.originalname}" is not a valid JPEG, PNG, WEBP, or AVIF image.`,
        400
      );
    }
  }

  const useCloudinary = isCloudinaryConfigured();
  if (process.env.NODE_ENV === 'production' && !useCloudinary) {
    throw new AppError(
      'Cloudinary image storage is not configured on the production server.',
      503
    );
  }

  const uploaded = [];
  try {
    for (const file of files) {
      const result = useCloudinary
        ? await uploadBufferToCloudinary(file.buffer)
        : await saveBufferLocally(file);
      uploaded.push(result);
    }
    return uploaded;
  } catch (err) {
    // Clean up any partial uploads from this batch
    await Promise.all(uploaded.map((img) => deleteImageFromStorage(img.publicId)));
    throw err;
  }
};

module.exports = {
  upload,
  uploadImagesToStorage,
  deleteImageFromStorage,
  UPLOADS_DIR,
};
