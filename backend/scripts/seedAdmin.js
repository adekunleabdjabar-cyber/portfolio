// Creates the first admin from environment variables. Safe to re-run: it will not overwrite an existing account.
const mongoose = require('mongoose');
const { env, validateEnv } = require('../config/env');
const { connectDB } = require('../config/db');
const Admin = require('../models/Admin');

(async () => {
  try {
    validateEnv();
    const { ADMIN_USERNAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
    if (!ADMIN_USERNAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) throw new Error('Set ADMIN_USERNAME, ADMIN_EMAIL and ADMIN_PASSWORD in your environment.');
    if (ADMIN_PASSWORD.length < 10 || ADMIN_PASSWORD === 'use-a-long-unique-password') throw new Error('ADMIN_PASSWORD must be unique and at least 10 characters.');

    await connectDB(env.mongoUri);
    const existing = await Admin.findOne({ username: ADMIN_USERNAME.toLowerCase() });
    if (existing) {
      console.log(`Admin "${existing.username}" already exists. Nothing changed.`);
    } else {
      await Admin.create({ username: ADMIN_USERNAME, email: ADMIN_EMAIL, passwordHash: await Admin.hashPassword(ADMIN_PASSWORD) });
      console.log(`Admin "${ADMIN_USERNAME.toLowerCase()}" created. You can now remove ADMIN_PASSWORD from your environment.`);
    }
  } catch (e) {
    console.error('Seed failed:', e.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
