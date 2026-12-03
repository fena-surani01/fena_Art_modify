const express = require('express');
const router = express.Router();
const { getHappyCustomers } = require('../controllers/galleryController');

// Public: guests can browse without logging in
router.get('/', getHappyCustomers);

module.exports = router;
