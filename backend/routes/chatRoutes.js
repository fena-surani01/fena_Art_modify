const express = require('express');
const router = express.Router();
const { sendMessage } = require('../controllers/chatController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

router.post('/', verifyToken, requireRole('customer'), sendMessage);

module.exports = router;
