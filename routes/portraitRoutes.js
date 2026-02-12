const express = require('express');
const router = express.Router();
const portraitController = require('../controllers/portraitController');
const { auth } = require('../middleware/auth');

// 获取当前用户画像
router.get('/', auth, portraitController.getPortrait);
// 保存/更新用户画像
router.post('/', auth, portraitController.savePortrait);

module.exports = router;
