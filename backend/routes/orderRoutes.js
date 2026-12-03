const express = require('express');
const router = express.Router();
const { getMyOrders, cancelOrder, requestReturn, trackOrder } = require('../controllers/orderController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

router.use(verifyToken, requireRole('customer'));
router.get('/', getMyOrders);
router.put('/:id/cancel', cancelOrder);
router.post('/:id/return', requestReturn);
router.get('/:id/track', trackOrder);

module.exports = router;
