const express = require('express');
const router = express.Router();
const { getArts, getArtistOptions, getArt, addArt, updateArt, deleteArt } = require('../controllers/artAdminController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

// Mounted at /api/admin/arts
router.use(verifyToken, requireRole('admin'));

router.get('/', getArts);
router.get('/artists', getArtistOptions);
router.get('/:id', getArt);
router.post('/', addArt);
router.put('/:id', updateArt);
router.delete('/:id', deleteArt);

module.exports = router;
