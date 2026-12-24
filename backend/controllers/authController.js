const Admin = require('../models/Admin');
const { ok, fail, asyncHandler } = require('../utils/apiResponse');

const MAX_FAILS = 5;
const LOCK_MS = 15 * 60 * 1000;
// Used to equalise timing when the account does not exist
const DUMMY_HASH = '$2a$12$C6UzMDM.H6dfI/f/IKcEeO5nB6r1v2yQ7zXg7J1tG1o0Zb6v5yQ0e';

exports.login = asyncHandler(async (req, res) => {
  const { username, password } = req.body;
  const admin = await Admin.findOne({ $or: [{ username: String(username).toLowerCase() }, { email: String(username).toLowerCase() }] }).select(
    '+passwordHash +failedLogins +lockUntil'
  );

  if (admin && admin.lockUntil && admin.lockUntil > new Date()) {
    return fail(res, 429, 'Account temporarily locked. Try again later.');
  }

  const valid = admin ? await admin.verifyPassword(password) : await require('bcryptjs').compare(password, DUMMY_HASH).then(() => false);
  if (!admin || !valid) {
    if (admin) {
      admin.failedLogins += 1;
      if (admin.failedLogins >= MAX_FAILS) {
        admin.lockUntil = new Date(Date.now() + LOCK_MS);
        admin.failedLogins = 0;
      }
      await admin.save();
    }
    return fail(res, 401, 'Invalid credentials');
  }

  admin.failedLogins = 0;
  admin.lockUntil = undefined;
  await admin.save();

  // Regenerate the session to prevent fixation
  return req.session.regenerate((err) => {
    if (err) return fail(res, 500, 'Could not start session');
    req.session.adminId = admin.id;
    return ok(res, { id: admin.id, username: admin.username, email: admin.email });
  });
});

exports.logout = (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('portfolio.sid');
    ok(res, null);
  });
};

exports.me = asyncHandler(async (req, res) => {
  const admin = await Admin.findById(req.session.adminId);
  if (!admin) return fail(res, 401, 'Authentication required');
  return ok(res, { id: admin.id, username: admin.username, email: admin.email });
});

exports.changePassword = asyncHandler(async (req, res) => {
  const admin = await Admin.findById(req.session.adminId).select('+passwordHash');
  if (!admin || !(await admin.verifyPassword(req.body.currentPassword))) return fail(res, 400, 'Current password is incorrect');
  admin.passwordHash = await Admin.hashPassword(req.body.newPassword);
  await admin.save();
  return ok(res, null, 200, { message: 'Password updated' });
});
