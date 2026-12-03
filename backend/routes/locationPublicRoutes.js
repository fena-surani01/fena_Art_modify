const express = require('express');
const router = express.Router();
const { getLocations } = require('../controllers/locationPublicController');
const { verifyToken } = require('../middleware/authMiddleware');

router.get('/', verifyToken, getLocations);

module.exports = router;
