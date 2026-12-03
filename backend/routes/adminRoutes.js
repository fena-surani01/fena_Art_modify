const express = require('express');
const router = express.Router();
const { getDashboardStats } = require('../controllers/adminController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

router.get('/dashboard/stats', verifyToken, requireRole('admin', 'artist'), getDashboardStats);

// States & Cities -> /api/admin/locations/... (admin only, guarded inside)
router.use('/locations', require('./locationRoutes'));

module.exports = router;
