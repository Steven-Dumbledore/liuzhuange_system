const express = require('express');
const router = express.Router();
const recommendController = require('../controllers/recommendController');
const { optionalAuth, auth } = require('../middleware/auth');

// 首页推荐列表
router.get('/', optionalAuth, recommendController.recommend);
// 行为埋点
router.post('/track', auth, recommendController.trackBehavior);

module.exports = router;
