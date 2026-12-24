const router = require('express').Router();
const { body } = require('express-validator');
const c = require('../controllers/contactController');
const { requireAdmin } = require('../middleware/auth');
const { validate, validateObjectId } = require('../middleware/validate');
const { contactLimiter } = require('../middleware/rateLimit');

router.post(
  '/',
  contactLimiter,
  [
    body('name').isString().trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters'),
    body('email').isEmail().withMessage('A valid email is required').isLength({ max: 254 }),
    body('subject').isString().trim().isLength({ min: 3, max: 150 }).withMessage('Subject must be 3-150 characters'),
    body('message').isString().trim().isLength({ min: 10, max: 5000 }).withMessage('Message must be 10-5000 characters'),
  ],
  validate,
  c.submit
);

module.exports = router;
// Admin inbox routes are mounted separately as /api/messages
const inbox = require('express').Router();
inbox.use(requireAdmin);
inbox.get('/', c.list);
inbox.patch('/:id', validateObjectId(), c.setRead);
inbox.delete('/:id', validateObjectId(), c.remove);
module.exports.inbox = inbox;
