const mongoose = require('mongoose');
const Review = require('../models/Review');
const Art = require('../models/Art');
const ArtImage = require('../models/ArtImage');

// Ported from Art/admin/controllers/reviewController.js

// Art.rating / total_reviews = average / count of approved reviews (old calculated_rating)
const recomputeArtRating = async (artId) => {
    const [agg] = await Review.aggregate([
        { $match: { art: artId, is_approved: true } },
        { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } }
    ]);
    await Art.findByIdAndUpdate(artId, {
        rating: agg ? Math.round(agg.avg * 10) / 10 : 0,
        total_reviews: agg ? agg.count : 0
    });
};

// @route GET /api/admin/reviews
exports.getReviews = async (req, res) => {
    try {
        const reviews = await Review.find()
            .populate('user', 'name email')
            .populate('art', 'title')
            .populate('custom_request', 'description reference_image')
            .sort({ createdAt: -1 })
            .lean();

        // First image per art, like old MIN(ai.image_path)
        const artIds = reviews.map((r) => r.art?._id).filter(Boolean);
        const images = await ArtImage.find({ category: 'Art', art: { $in: artIds } }).sort({ createdAt: 1 }).lean();
        const firstImage = {};
        images.forEach((img) => { firstImage[img.art] ??= img.url; });
        reviews.forEach((r) => {
            r.art_image = r.art ? firstImage[r.art._id] || '' : r.custom_request?.reference_image || '';
        });

        res.status(200).json({ success: true, reviews });
    } catch (error) {
        console.error('Get Reviews Error:', error);
        res.status(500).json({ success: false, message: 'Error loading reviews' });
    }
};

// @route PUT /api/admin/reviews/:id/approve  body: { is_approved }
exports.approveReview = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid review id' });
        if (typeof req.body.is_approved !== 'boolean') return res.status(400).json({ success: false, message: 'is_approved must be true or false' });

        const review = await Review.findByIdAndUpdate(req.params.id, { is_approved: req.body.is_approved }, { new: true });
        if (!review) return res.status(404).json({ success: false, message: 'Review not found' });
        if (review.art) await recomputeArtRating(review.art);

        res.status(200).json({ success: true, message: 'Review status updated', review });
    } catch (error) {
        console.error('Approve Review Error:', error);
        res.status(500).json({ success: false, message: 'Failed to update review status' });
    }
};

// @route GET /api/admin/reviews/check-new  (unapproved reviews)
exports.checkNewReviews = async (req, res) => {
    try {
        const new_count = await Review.countDocuments({ is_approved: false });
        res.status(200).json({ success: true, new_count });
    } catch (error) {
        console.error('Check New Reviews Error:', error);
        res.status(500).json({ success: false, new_count: 0 });
    }
};
