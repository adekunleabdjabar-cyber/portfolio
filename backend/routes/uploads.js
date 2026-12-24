const router = require('express').Router();
const c = require('../controllers/uploadController');
const upload = require('../middleware/upload');
const { requireAdmin } = require('../middleware/auth');

router.post('/', requireAdmin, upload.array('images', 10), c.upload);
router.delete('/', requireAdmin, c.remove);

module.exports = router;
