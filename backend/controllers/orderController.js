const mongoose = require('mongoose');
const Order = require('../models/Order');
const Return = require('../models/Return');
const Review = require('../models/Review');
const CustomRequest = require('../models/CustomRequest');
const Art = require('../models/Art');
const ArtImage = require('../models/ArtImage');
const notify = require('../utils/notify');

// Ported from Art/user/controller/orderController.js + models/{orderModel,returnModel}.js
const CANCELLABLE = ['Pending', 'Processing'];
const RETURN_REASONS = ['Different Art', 'Defective product', 'Not Like', 'Other'];

const badId = (res) => res.status(400).json({ success: false, message: 'Invalid order id' });

// @route GET /api/orders  (my orders with items + my custom requests)
exports.getMyOrders = async (req, res) => {
    try {
        const userId = req.user._id;
        const orders = await Order.find({ user: userId })
            .populate('items.art', 'title art_type art_size artist_name')
            .sort({ createdAt: -1 })
            .lean();
        const orderIds = orders.map((o) => o._id);
        const artIds = orders.flatMap((o) => o.items.map((i) => i.art?._id)).filter(Boolean);

        const [images, reviews, returns, customRequests] = await Promise.all([
            ArtImage.find({ category: 'Art', art: { $in: artIds } }).sort({ createdAt: 1 }).lean(),
            Review.find({ user: userId, order: { $in: orderIds } }).lean(),
            Return.find({ order: { $in: orderIds } }).sort({ estimated_pickup: -1 }).lean(),
            CustomRequest.find({ user: userId }).sort({ createdAt: -1 }).lean()
        ]);

        const firstImage = {};
        images.forEach((img) => { firstImage[img.art] ??= img.url; });
        const pickup = {};
        returns.forEach((r) => { pickup[r.order] ??= r.estimated_pickup; }); // latest, like old MAX(estimated_pickup)

        orders.forEach((order) => {
            order.estimated_pickup = pickup[order._id] || null;
            order.items = order.items.map((item) => {
                const art = item.art || {};
                const review = reviews.find((r) => String(r.order) === String(order._id) && String(r.art) === String(art._id));
                return {
                    art_id: art._id,
                    title: art.title || item.title,
                    art_type: art.art_type || '',
                    art_size: art.art_size || '',
                    artist_name: art.artist_name || '',
                    image_path: firstImage[art._id] || '',
                    price: item.price,
                    quantity: item.quantity,
                    review_rating: review?.rating || null,
                    review_comment: review?.comment || ''
                };
            });
        });

        res.status(200).json({ success: true, orders, customRequests });
    } catch (error) {
        console.error('Get My Orders Error:', error);
        res.status(500).json({ success: false, message: 'Error loading orders' });
    }
};

// @route PUT /api/orders/:id/cancel
exports.cancelOrder = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return badId(res);

        // Conditional update so two clicks can't restore stock twice
        const order = await Order.findOneAndUpdate(
            { _id: req.params.id, user: req.user._id, status: { $in: CANCELLABLE } },
            { status: 'Cancelled' },
            { new: true }
        );
        if (!order) return res.status(400).json({ success: false, message: 'Order cannot be cancelled' });

        // Checkout decremented stock; give it back
        if (order.items.length) {
            await Art.bulkWrite(order.items.map((i) => ({
                updateOne: { filter: { _id: i.art }, update: { $inc: { stock: i.quantity } } }
            })));
        }

        await notify({ role: 'admin', type: 'cancel', title: 'Order Cancelled', message: `${req.user.name} cancelled order #ORD-${String(order._id).slice(-6).toUpperCase()}.` });
        res.status(200).json({ success: true, message: 'Order cancelled successfully' });
    } catch (error) {
        console.error('Cancel Order Error:', error);
        res.status(500).json({ success: false, message: 'Failed to cancel order' });
    }
};

// @route POST /api/orders/:id/return  body: { reason, other_reason }
exports.requestReturn = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return badId(res);
        const { reason } = req.body;
        const other_reason = String(req.body.other_reason || '').trim();
        if (!RETURN_REASONS.includes(reason)) return res.status(400).json({ success: false, message: 'Please select a valid reason' });
        if (reason === 'Other' && !other_reason) return res.status(400).json({ success: false, message: 'Please specify the reason' });

        const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
        if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
        if (order.status !== 'Delivered') return res.status(400).json({ success: false, message: 'Only delivered orders can be returned' });
        if (await Return.exists({ order: order._id })) return res.status(400).json({ success: false, message: 'A return has already been requested for this order' });

        // Old code: pickup = today + 3 days, no return window
        const estimated_pickup = new Date();
        estimated_pickup.setDate(estimated_pickup.getDate() + 3);

        const updated = await Order.findOneAndUpdate({ _id: order._id, status: 'Delivered' }, { status: 'Return Requested' });
        if (!updated) return res.status(400).json({ success: false, message: 'Only delivered orders can be returned' });
        try {
            await Return.create({ order: order._id, user: req.user._id, reason, other_reason, estimated_pickup });
        } catch (err) {
            await Order.updateOne({ _id: order._id }, { status: 'Delivered' }); // roll back status
            throw err;
        }

        await notify({ role: 'admin', type: 'return', title: 'Return Requested', message: `${req.user.name} requested a return for order #ORD-${String(order._id).slice(-6).toUpperCase()} (${reason}).` });
        res.status(201).json({
            success: true,
            estimated_pickup: estimated_pickup.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
        });
    } catch (error) {
        console.error('Return Request Error:', error);
        res.status(500).json({ success: false, message: 'Failed to process return request' });
    }
};

// @route GET /api/orders/:id/track  (own orders only; old version was public and leaked any order)
exports.trackOrder = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return badId(res);
        const order = await Order.findOne({ _id: req.params.id, user: req.user._id }, 'status createdAt total_amount').lean();
        if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
        const ret = await Return.findOne({ order: order._id }).sort({ estimated_pickup: -1 }).lean();
        res.status(200).json({ success: true, order: { ...order, estimated_pickup: ret?.estimated_pickup || null } });
    } catch (error) {
        console.error('Track Order Error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};
