const express = require('express');
const router = express.Router();
const { getCheckoutSummary, processCheckout } = require('../controllers/checkoutController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

router.use(verifyToken, requireRole('customer'));

router.get('/', getCheckoutSummary);
router.post('/process', processCheckout);

module.exports = router;
