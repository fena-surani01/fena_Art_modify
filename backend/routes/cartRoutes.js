const express = require('express');
const router = express.Router();
const { addToCart, getCart, removeCartItem, updateQuantity, getCartCount, getCartItemIds } = require('../controllers/cartController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

router.use(verifyToken, requireRole('customer'));

router.get('/', getCart);
router.post('/', addToCart);
router.get('/count', getCartCount);
router.get('/items', getCartItemIds);
router.delete('/:id', removeCartItem);
router.put('/:id/quantity', updateQuantity);

module.exports = router;
