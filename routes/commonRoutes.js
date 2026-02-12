const express = require('express');
const router = express.Router();
const commonController = require('../controllers/commonController');
const { auth } = require('../middleware/auth');

// 通用上传接口，需要登录
router.post('/upload', auth, commonController.uploadImage);

module.exports = router;
