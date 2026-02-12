const express = require('express');
const router = express.Router();
const { getOverview } = require('../controllers/statsController');

// GET /api/stats/overview
router.get('/overview', getOverview);

module.exports = router;
