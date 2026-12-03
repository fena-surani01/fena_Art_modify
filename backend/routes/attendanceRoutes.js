const express = require('express');
const router = express.Router();
const c = require('../controllers/attendanceController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

const artist = [verifyToken, requireRole('artist')];
const admin = [verifyToken, requireRole('admin')];

router.post('/check-in', artist, c.checkIn);
router.post('/check-out', artist, c.checkOut);
router.post('/leave', artist, c.requestLeave);
router.get('/live-status', artist, c.getLiveStatus);
router.get('/weekly', artist, c.getArtistWeeklyData);
router.get('/daily', admin, c.getAdminDailyData);
router.put('/update-status', admin, c.adminUpdateStatus);

module.exports = router;
