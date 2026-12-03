const express = require('express');
const router = express.Router();
const { getArts, getArtById } = require('../controllers/artController');

// Public: guests can browse without logging in
router.get('/', getArts);
router.get('/:id', getArtById);

module.exports = router;
