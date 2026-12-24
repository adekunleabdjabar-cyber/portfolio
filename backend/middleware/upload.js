const multer = require('multer');

const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp']);

// Memory storage: files are validated (magic bytes) in services/storage before being persisted.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 10 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED.has(file.mimetype)) {
      const err = new Error('Only JPG, PNG or WebP images are allowed');
      err.status = 400;
      return cb(err);
    }
    return cb(null, true);
  },
});

module.exports = upload;
