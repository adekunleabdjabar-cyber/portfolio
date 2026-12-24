const router = require('express').Router();
const { body } = require('express-validator');
const c = require('../controllers/profileController');
const { requireAdmin } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

router.get('/', c.getProfile);
router.put(
  '/',
  requireAdmin,
  [
    body('name').optional().isString().trim().notEmpty().isLength({ max: 100 }),
    body('title').optional().isString().trim().notEmpty().isLength({ max: 100 }),
    body('email').optional({ values: 'falsy' }).isEmail().withMessage('Invalid email address'),
    body('biography').optional().isArray({ max: 10 }),
    body('interests').optional().isArray({ max: 20 }),
  ],
  validate,
  c.updateProfile
);

module.exports = router;
