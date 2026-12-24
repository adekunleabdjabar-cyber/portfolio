const router = require('express').Router();
const { body } = require('express-validator');
const c = require('../controllers/profileController');
const { requireAdmin } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

router.get('/', c.getSettings);
router.put(
  '/',
  requireAdmin,
  [
    body('siteName').optional().isString().trim().notEmpty().isLength({ max: 80 }),
    body('initials').optional().isString().trim().isLength({ min: 1, max: 4 }),
    body('seo.title').optional().isString().isLength({ max: 70 }),
    body('seo.description').optional().isString().isLength({ max: 170 }),
  ],
  validate,
  c.updateSettings
);

module.exports = router;
