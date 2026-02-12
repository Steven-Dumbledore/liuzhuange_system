const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { auth, adminOnly } = require('../middleware/auth');

router.get('/users', auth, adminOnly, adminController.userList);
router.put('/users/:userId/status', auth, adminOnly, adminController.setUserStatus);
router.delete('/users/:userId', auth, adminOnly, adminController.deleteUser);
router.get('/publish', auth, adminOnly, adminController.publishList);
router.delete('/publish/:publishId', auth, adminOnly, adminController.deletePublish);

module.exports = router;
