const mongoose = require('mongoose');
const Art = require('../models/Art');
const ArtImage = require('../models/ArtImage');
const Review = require('../models/Review');

// @desc    Get all arts for the home page (each with its image URLs)
// @route   GET /api/arts
// @access  Private (Customer)
exports.getArts = async (req, res) => {
    try {
        const [arts, images] = await Promise.all([
            Art.find().sort({ createdAt: 1 }).lean(),
            ArtImage.find({ category: 'Art' }).sort({ createdAt: 1 }).lean()
        ]);

        const imagesByArt = {};
        images.forEach((img) => {
            const key = String(img.art);
            (imagesByArt[key] = imagesByArt[key] || []).push(img.url);
        });

        res.status(200).json({
            success: true,
            arts: arts.map((art) => ({ ...art, images: imagesByArt[String(art._id)] || [] }))
        });
    } catch (error) {
        console.error('Get Arts Error:', error);
        res.status(500).json({ success: false, message: 'Failed to load arts.' });
    }
};

// @desc    One art with all its images + approved reviews (art details page)
// @route   GET /api/arts/:id
// @access  Private (Customer)
exports.getArtById = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid art id' });

        const [art, images, reviews] = await Promise.all([
            Art.findById(req.params.id).lean(),
            ArtImage.find({ category: 'Art', art: req.params.id }).sort({ createdAt: 1 }).lean(),
            Review.find({ art: req.params.id, is_approved: true }).sort({ createdAt: -1 }).populate('user', 'name').lean()
        ]);
        if (!art) return res.status(404).json({ success: false, message: 'Artwork not found' });

        // Old page showed the average of approved reviews, like the shop cards
        const avg = reviews.length ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0;
        res.status(200).json({
            success: true,
            // No approved reviews yet: keep the stored rating, same as the shop cards
            art: { ...art, images: images.map((img) => img.url), rating: reviews.length ? avg.toFixed(1) : art.rating, total_reviews: reviews.length },
            reviews: reviews.map((r) => ({
                _id: r._id,
                rating: r.rating,
                comment: r.comment,
                createdAt: r.createdAt,
                customer_name: r.user?.name || 'Customer'
            }))
        });
    } catch (error) {
        console.error('Get Art Error:', error);
        res.status(500).json({ success: false, message: 'Failed to load artwork.' });
    }
};
