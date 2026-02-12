const express = require('express');
const router = express.Router();
const messageController = require('../controllers/messageController');
const { auth } = require('../middleware/auth');

router.get('/list', auth, messageController.list);
router.get('/unread-count', auth, messageController.unreadCount);
router.post('/', auth, messageController.send);
router.put('/:msgId/read', auth, messageController.markRead);
router.put('/conversation/:targetUserId/read', auth, messageController.markConversationRead);
router.delete('/conversation/:targetUserId', auth, messageController.deleteConversation);

module.exports = router;
