const express = require('express');
const router = express.Router();
const publishController = require('../controllers/publishController');
const { auth } = require('../middleware/auth');

router.get('/list', publishController.list);
router.get('/my-list', auth, publishController.myList);
router.get('/map-markers', publishController.mapMarkers);
router.get('/:publishId', publishController.getById);

router.post('/', auth, publishController.create);
router.put('/:publishId', auth, publishController.update);
router.delete('/:publishId', auth, publishController.remove);

module.exports = router;
