const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const { env } = require('../config/env');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');

let cloudinary = null;
if (env.cloudinaryEnabled) {
  cloudinary = require('cloudinary').v2;
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
}

// Detect real image type from magic bytes (do not trust client mimetype/extension).
function detectImageType(buf) {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length > 8 && buf.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.length > 12 && buf.slice(0, 4).toString() === 'RIFF' && buf.slice(8, 12).toString() === 'WEBP') return 'webp';
  return null;
}

async function saveImage(buffer, folder = 'portfolio') {
  const type = detectImageType(buffer);
  if (!type) {
    const err = new Error('Only JPG, PNG or WebP images are allowed');
    err.status = 400;
    throw err;
  }

  if (cloudinary) {
    const result = await new Promise((resolve, reject) => {
      cloudinary.uploader
        .upload_stream({ folder, resource_type: 'image', quality: 'auto', fetch_format: 'auto' }, (e, r) => (e ? reject(e) : resolve(r)))
        .end(buffer);
    });
    return { url: result.secure_url, publicId: result.public_id };
  }

  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const name = `${crypto.randomBytes(16).toString('hex')}.${type}`;
  await fs.writeFile(path.join(UPLOAD_DIR, name), buffer);
  return { url: `/uploads/${name}`, publicId: `local:${name}` };
}

async function deleteImage(publicId) {
  if (!publicId) return;
  try {
    if (publicId.startsWith('local:')) {
      const file = path.basename(publicId.slice(6)); // basename blocks path traversal
      await fs.unlink(path.join(UPLOAD_DIR, file));
    } else if (cloudinary) {
      await cloudinary.uploader.destroy(publicId);
    }
  } catch (e) {
    console.warn('[storage] could not delete image:', e.message);
  }
}

module.exports = { saveImage, deleteImage, UPLOAD_DIR };
