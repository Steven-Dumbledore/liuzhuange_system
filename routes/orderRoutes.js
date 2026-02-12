const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { auth } = require('../middleware/auth');

router.get('/list', auth, orderController.list);
router.get('/:orderId', auth, orderController.getById);
router.post('/', auth, orderController.create);
router.post('/:orderId/pay', auth, orderController.pay);
router.post('/:orderId/deliver', auth, orderController.deliver);
router.post('/:orderId/receive', auth, orderController.receive);
router.post('/:orderId/cancel', auth, orderController.cancel);

module.exports = router;
