const express = require('express');
const router = express.Router();
const { getProfile, updateProfile } = require('../controllers/profileController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

// Mounted at /api/admin/profile
router.use(verifyToken, requireRole('admin', 'artist'));

router.get('/', getProfile);
router.put('/', updateProfile);

module.exports = router;
