const express = require('express');
const router = express.Router();
const { getReturns, updateReturnStatus, checkNewReturns } = require('../controllers/returnController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

router.use(verifyToken, requireRole('admin'));
router.get('/check-new', checkNewReturns);
router.get('/', getReturns);
router.put('/:id/status', updateReturnStatus);

module.exports = router;
