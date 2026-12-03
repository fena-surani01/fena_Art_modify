const express = require('express');
const router = express.Router();
const {
    getArtists, getArtist, addArtist, updateArtist, deleteArtist, loginAsArtist
} = require('../controllers/artistController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

// Mounted at /api/admin/artists
router.use(verifyToken, requireRole('admin'));

router.get('/', getArtists);
router.post('/', addArtist);
router.get('/:id', getArtist);
router.put('/:id', updateArtist);
router.delete('/:id', deleteArtist);
router.post('/:id/login-as', loginAsArtist);

module.exports = router;
