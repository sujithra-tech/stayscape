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
        transformation: [{ width: 1600, crop: 'limit' }, { quality: 'auto', fetch_format: 'auto' }],
      },
      (error, result) => {
        if (error) return reject(error);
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

const uploadImagesToStorage = async (files = []) => {
  if (!files || files.length === 0) return [];
  const useCloudinary = isCloudinaryConfigured();

  const results = await Promise.all(
    files.map((file) =>
      useCloudinary ? uploadBufferToCloudinary(file.buffer) : saveBufferLocally(file)
    )
  );
  return results;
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

module.exports = {
  upload,
  uploadImagesToStorage,
  deleteImageFromStorage,
  UPLOADS_DIR,
};
