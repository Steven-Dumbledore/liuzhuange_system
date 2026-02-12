const express = require('express');
const router = express.Router();
const carbonController = require('../controllers/carbonController');

router.get('/stats', carbonController.stats);

module.exports = router;
