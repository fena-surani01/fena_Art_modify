const express = require('express');
const router = express.Router();
const { getArtists } = require('../controllers/artistPublicController');

// Public: guests can browse without logging in
router.get('/', getArtists);

module.exports = router;
