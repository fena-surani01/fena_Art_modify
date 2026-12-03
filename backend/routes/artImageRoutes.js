const express = require('express');
const router = express.Router();
const {
    getOptions, getArtImages, getArtImage, addArtImages, updateArtImage, deleteArtImage
} = require('../controllers/artImageController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

// Mounted at /api/admin/art-images
router.use(verifyToken, requireRole('admin'));

router.get('/', getArtImages);
router.get('/options', getOptions);
router.get('/:id', getArtImage);
router.post('/', addArtImages);
router.put('/:id', updateArtImage);
router.delete('/:id', deleteArtImage);

module.exports = router;
