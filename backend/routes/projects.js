const router = require('express').Router();
const { body } = require('express-validator');
const c = require('../controllers/projectController');
const Project = require('../models/Project');
const { requireAdmin } = require('../middleware/auth');
const { validate, validateObjectId } = require('../middleware/validate');

const urlRule = (f) => body(f).optional({ values: 'falsy' }).isURL({ protocols: ['http', 'https'], require_protocol: true }).withMessage(`${f} must be a valid http(s) URL`);

const projectRules = (creating) => [
  creating
    ? body('title').isString().trim().notEmpty().isLength({ max: 120 }).withMessage('Title is required (max 120 characters)')
    : body('title').optional().isString().trim().notEmpty().isLength({ max: 120 }),
  creating
    ? body('shortDescription').isString().trim().notEmpty().isLength({ max: 300 }).withMessage('Short description is required (max 300 characters)')
    : body('shortDescription').optional().isString().trim().notEmpty().isLength({ max: 300 }),
  body('description').optional().isString().isLength({ max: 8000 }),
  body('category').optional().isIn(Project.CATEGORIES),
  body('status').optional().isIn(Project.STATUSES),
  body('technologies').optional().isArray({ max: 30 }),
  body('features').optional().isArray({ max: 30 }),
  body('screenshots').optional().isArray({ max: 12 }),
  body('featured').optional().isBoolean(),
  body('published').optional().isBoolean(),
  urlRule('githubUrl'),
  urlRule('liveUrl'),
];

// Public
router.get('/', c.listPublic);

// Admin (declared before "/:slug" so they are not captured by it)
router.get('/admin/all', requireAdmin, c.listAdmin);
router.get('/admin/:id', requireAdmin, validateObjectId(), c.getAdmin);
router.patch('/reorder', requireAdmin, [body('ids').isArray({ min: 1, max: 500 })], validate, c.reorder);
router.post('/', requireAdmin, projectRules(true), validate, c.create);
router.put('/:id', requireAdmin, validateObjectId(), projectRules(false), validate, c.update);
router.delete('/:id', requireAdmin, validateObjectId(), c.remove);

// Public detail by slug
router.get('/:slug', c.getPublic);

module.exports = router;
