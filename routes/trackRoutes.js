const express = require('express');
const router = express.Router();
const trackController = require('../controllers/trackController');

router.get('/list', trackController.list);

module.exports = router;
