const express = require('express');
const router = express.Router();
const { getOrders, getOrderItems, updateOrderStatus, checkNewOrders } = require('../controllers/orderAdminController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

router.use(verifyToken, requireRole('admin'));
router.get('/check-new', checkNewOrders);
router.get('/', getOrders);
router.get('/:id/items', getOrderItems);
router.put('/:id/status', updateOrderStatus);

module.exports = router;
