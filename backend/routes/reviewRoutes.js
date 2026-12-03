const express = require('express');
const router = express.Router();
const { getPendingReviews, submitReview, getApprovedReviews } = require('../controllers/reviewController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

// Public: guests can browse without logging in
router.get('/approved', getApprovedReviews);
router.get('/pending', verifyToken, requireRole('customer'), getPendingReviews);
router.post('/', verifyToken, requireRole('customer'), submitReview);

module.exports = router;
