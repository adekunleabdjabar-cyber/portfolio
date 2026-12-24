require('dotenv').config();

const isProd = process.env.NODE_ENV === 'production';

const env = {
  isProd,
  port: Number(process.env.PORT) || 5000,
  siteUrl: (process.env.SITE_URL || `http://localhost:${process.env.PORT || 5000}`).replace(/\/$/, ''),
  corsOrigins: (process.env.CORS_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean),
  mongoUri: process.env.MONGODB_URI,
  sessionSecret: process.env.SESSION_SECRET,
  cookieSameSite: process.env.COOKIE_SAMESITE || 'lax',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
  },
  smtp: {
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    to: process.env.NOTIFY_EMAIL_TO,
  },
};

env.cloudinaryEnabled = Boolean(env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret);
env.smtpEnabled = Boolean(env.smtp.host && env.smtp.user && env.smtp.pass && env.smtp.to);

function validateEnv() {
  const missing = [];
  if (!env.mongoUri) missing.push('MONGODB_URI');
  if (!env.sessionSecret || env.sessionSecret === 'change-me') missing.push('SESSION_SECRET');
  if (missing.length) {
    throw new Error(`Missing or insecure environment variables: ${missing.join(', ')}. See .env.example.`);
  }
  if (isProd && !env.cloudinaryEnabled) {
    console.warn('[warn] Cloudinary is not configured. Local uploads will not persist on most hosts.');
  }
}

module.exports = { env, validateEnv };
