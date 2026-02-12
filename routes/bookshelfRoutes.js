const express = require('express');
const router = express.Router();
const bookshelfController = require('../controllers/bookshelfController');
const { auth } = require('../middleware/auth');

router.get('/', auth, bookshelfController.list);
router.post('/', auth, bookshelfController.add);
router.put('/:shelfId', auth, bookshelfController.update);
router.delete('/:shelfId', auth, bookshelfController.remove);

module.exports = router;
