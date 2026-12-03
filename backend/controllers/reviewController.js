const mongoose = require('mongoose');
const Review = require('../models/Review');
const Order = require('../models/Order');
const CustomRequest = require('../models/CustomRequest');
const Art = require('../models/Art');
const ArtImage = require('../models/ArtImage');
const User = require('../models/User');
const notify = require('../utils/notify');

// Ported from Art/user/controller/reviewController.js.
// Art.rating/total_reviews are NOT touched here: reviewAdminController recomputes them on approval.

const shortId = (id) => String(id).slice(-6).toUpperCase();

// @route GET /api/reviews/pending  (delivered order items + delivered custom requests not yet reviewed)
exports.getPendingReviews = async (req, res) => {
    try {
        const userId = req.user._id;
        const [orders, reviews, customRequests] = await Promise.all([
            Order.find({ user: userId, status: 'Delivered' }).populate('items.art', 'title').sort({ delivered_at: 1 }).lean(),
            Review.find({ user: userId, order: { $ne: null } }, 'order art').lean(),
            CustomRequest.find({ user: userId, status: 'Delivered', rating: null }).sort({ createdAt: 1 }).lean()
        ]);

        const reviewed = new Set(reviews.map((r) => `${r.order}_${r.art}`));
        const orderItems = [];
        orders.forEach((o) => o.items.forEach((i) => {
            if (!i.art || reviewed.has(`${o._id}_${i.art._id}`)) return;
            if (orderItems.some((x) => String(x.order_id) === String(o._id) && String(x.art_id) === String(i.art._id))) return;
            orderItems.push({ order_id: o._id, art_id: i.art._id, title: i.art.title || i.title });
        }));

        const images = await ArtImage.find({
            $or: [{ art: { $in: orderItems.map((i) => i.art_id) } }, { custom_request: { $in: customRequests.map((c) => c._id) } }]
        }).sort({ createdAt: 1 }).lean();
        const firstImage = {};
        images.forEach((img) => { firstImage[img.art || img.custom_request] ??= img.url; });

        const items = [
            ...orderItems.map((i) => ({ ...i, image_path: firstImage[i.art_id] || '' })),
            ...customRequests.map((c) => ({
                custom_request_id: c._id,
                title: `Custom Art #REQ-${shortId(c._id)}`,
                image_path: firstImage[c._id] || c.reference_image || ''
            }))
        ];
        res.status(200).json({ success: true, items });
    } catch (error) {
        console.error('Pending Reviews Error:', error);
        res.status(500).json({ success: false, items: [] });
    }
};

// @route POST /api/reviews  body: { order_id, art_id } | { custom_request_id }, rating, comment
exports.submitReview = async (req, res) => {
    try {
        const userId = req.user._id;
        const { order_id, art_id, custom_request_id } = req.body;
        const rating = Number(req.body.rating);
        const comment = String(req.body.comment || '').trim();
        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
            return res.status(400).json({ success: false, message: 'Please select a star rating' });
        }

        if (custom_request_id) {
            if (!mongoose.isValidObjectId(custom_request_id)) return res.status(400).json({ success: false, message: 'Invalid request id' });
            // Old code stored the review on custom_requests; also keep a Review doc for the admin list
            const cr = await CustomRequest.findOneAndUpdate(
                { _id: custom_request_id, user: userId, status: 'Delivered', rating: null },
                { rating, customer_review: comment },
                { new: true }
            );
            if (!cr) return res.status(400).json({ success: false, message: 'This request cannot be reviewed' });
            await Review.create({ custom_request: cr._id, user: userId, rating, comment });
            return res.status(201).json({ success: true, message: 'Review submitted successfully' });
        }

        if (!mongoose.isValidObjectId(order_id) || !mongoose.isValidObjectId(art_id)) {
            return res.status(400).json({ success: false, message: 'Missing required fields' });
        }
        const order = await Order.exists({ _id: order_id, user: userId, status: 'Delivered', 'items.art': art_id });
        if (!order) return res.status(404).json({ success: false, message: 'Delivered order not found' });
        if (await Review.exists({ order: order_id, art: art_id, user: userId })) {
            return res.status(400).json({ success: false, message: 'You already reviewed this art' });
        }

        await Review.create({ order: order_id, art: art_id, user: userId, rating, comment });

        // Old code notified the artist (matched by artist_name)
        const art = await Art.findById(art_id, 'artist_name').lean();
        const artist = art?.artist_name && await User.findOne({ role: 'artist', name: art.artist_name }, '_id').lean();
        if (artist) await notify({ role: 'artist', user: artist._id, type: 'review', title: 'Congratulations!', message: `A customer left a ${rating}-star review on your artwork!` });

        res.status(201).json({ success: true, message: 'Review submitted successfully' });
    } catch (error) {
        console.error('Submit Review Error:', error);
        res.status(500).json({ success: false, message: 'Error submitting review' });
    }
};

// @route GET /api/reviews/approved  (grouped per art, as old home.js expects)
exports.getApprovedReviews = async (req, res) => {
    try {
        const reviews = await Review.find({ is_approved: true, art: { $ne: null }, comment: { $nin: [null, ''] } })
            .populate('user', 'name')
            .populate('art', 'title')
            .sort({ createdAt: -1 })
            .lean();

        const artIds = [...new Set(reviews.filter((r) => r.art).map((r) => String(r.art._id)))];
        const images = await ArtImage.find({ category: 'Art', art: { $in: artIds } }).sort({ createdAt: 1 }).lean();
        const firstImage = {};
        images.forEach((img) => { firstImage[img.art] ??= img.url; });

        const groups = {};
        reviews.forEach((r) => {
            if (!r.art) return; // art deleted
            const g = groups[r.art._id] ??= {
                art_id: r.art._id, art_title: r.art.title, art_image: firstImage[r.art._id] || '',
                total_rating: 0, review_count: 0, comments: []
            };
            g.total_rating += r.rating;
            g.review_count += 1;
            g.comments.push({
                customer_name: (r.user?.name || 'Customer').split(' ')[0], // first name only
                rating: r.rating,
                comment: r.comment,
                created_at: r.createdAt
            });
        });

        const grouped = Object.values(groups).map(({ total_rating, ...g }) => ({ ...g, avg_rating: (total_rating / g.review_count).toFixed(1) }));
        res.status(200).json({ success: true, reviews: grouped });
    } catch (error) {
        console.error('Approved Reviews Error:', error);
        res.status(500).json({ success: false, reviews: [] });
    }
};
