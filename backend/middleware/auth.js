const { fail } = require('../utils/apiResponse');

// Authorization: only a logged-in administrator session passes.
function requireAdmin(req, res, next) {
  if (req.session && req.session.adminId) return next();
  return fail(res, 401, 'Authentication required');
}

// CSRF defence for cookie sessions: state-changing requests must carry a custom header,
// which browsers will not send cross-site without a CORS preflight that we do not allow.
function requireCsrfHeader(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (req.get('X-Requested-With') === 'portfolio-admin' || req.path.startsWith('/contact')) return next();
  return fail(res, 403, 'Missing CSRF header');
}

module.exports = { requireAdmin, requireCsrfHeader };
