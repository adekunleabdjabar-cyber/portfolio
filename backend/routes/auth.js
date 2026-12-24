const router = require('express').Router();
const { body } = require('express-validator');
const c = require('../controllers/authController');
const { requireAdmin } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { loginLimiter } = require('../middleware/rateLimit');

router.post(
  '/login',
  loginLimiter,
  [body('username').isString().trim().notEmpty().isLength({ max: 254 }), body('password').isString().notEmpty().isLength({ max: 200 })],
  validate,
  c.login
);
router.post('/logout', c.logout);
router.get('/me', requireAdmin, c.me);
router.put(
  '/password',
  requireAdmin,
  [body('currentPassword').isString().notEmpty(), body('newPassword').isString().isLength({ min: 10, max: 200 }).withMessage('New password must be at least 10 characters')],
  validate,
  c.changePassword
);

module.exports = router;
