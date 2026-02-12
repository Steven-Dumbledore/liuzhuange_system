const express = require('express');
const router = express.Router();
const bookController = require('../controllers/bookController');

router.get('/:bookId', bookController.getBookById);

module.exports = router;
