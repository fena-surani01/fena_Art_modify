const express = require('express');
const router = express.Router();
const c = require('../controllers/customRequestAdminController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

// Mounted at /api/admin/custom-requests. Admin-only actions re-check role in the controller.
router.use(verifyToken, requireRole('admin', 'artist'));

router.get('/', c.getCustomRequests);
router.get('/check-new', c.checkNew);
router.put('/:id/status', c.updateStatus);
router.put('/:id/artist-status', c.updateArtistStatus);
router.put('/:id/assign', c.assignArtist);
router.put('/:id/toggle-gallery', c.toggleGallery);

module.exports = router;
