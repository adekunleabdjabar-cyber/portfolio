const router = require('express').Router();
const { body } = require('express-validator');
const c = require('../controllers/skillController');
const Skill = require('../models/Skill');
const { requireAdmin } = require('../middleware/auth');
const { validate, validateObjectId } = require('../middleware/validate');

const rules = (creating) => [
  creating ? body('name').isString().trim().notEmpty().isLength({ max: 40 }) : body('name').optional().isString().trim().notEmpty().isLength({ max: 40 }),
  body('category').optional().isIn(Skill.CATEGORIES),
  body('icon').optional().isString().isLength({ max: 60 }),
  body('level').optional().isIn(['', 'Learning', 'Familiar', 'Comfortable', 'Proficient']),
];

router.get('/', c.list);
router.patch('/reorder', requireAdmin, [body('ids').isArray({ min: 1, max: 500 })], validate, c.reorder);
router.post('/', requireAdmin, rules(true), validate, c.create);
router.put('/:id', requireAdmin, validateObjectId(), rules(false), validate, c.update);
router.delete('/:id', requireAdmin, validateObjectId(), c.remove);

module.exports = router;
