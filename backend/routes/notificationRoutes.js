const express = require('express');
const router = express.Router();
const { getNotifications, markAsRead, markAllAsRead } = require('../controllers/notificationController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

// Mounted at /api/admin/notifications
router.use(verifyToken, requireRole('admin', 'artist'));

router.get('/', getNotifications);
router.post('/read-all', markAllAsRead);
router.post('/:id/read', markAsRead);

module.exports = router;
