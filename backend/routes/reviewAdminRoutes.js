const express = require('express');
const router = express.Router();
const { getReviews, approveReview, checkNewReviews } = require('../controllers/reviewAdminController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

router.use(verifyToken, requireRole('admin'));
router.get('/check-new', checkNewReviews);
router.get('/', getReviews);
router.put('/:id/approve', approveReview);

module.exports = router;
