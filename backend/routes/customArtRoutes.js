const express = require('express');
const router = express.Router();
const { getPriceTable, submitCustomRequest } = require('../controllers/customArtController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

router.use(verifyToken, requireRole('customer'));
router.get('/price-table', getPriceTable);
router.post('/', submitCustomRequest);

module.exports = router;
