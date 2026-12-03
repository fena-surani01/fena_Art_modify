const mongoose = require('mongoose');
const Order = require('../models/Order');
const ArtImage = require('../models/ArtImage');

// Ported from Art/admin/controllers/orderController.js. Old code allowed any status from the dropdown (no transition rules, no stock restore).
const STATUSES = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Return Requested', 'Returned', 'Cancelled'];

// @route GET /api/admin/orders  (opening the page marks all orders as seen)
exports.getOrders = async (req, res) => {
    try {
        const orders = await Order.find().populate('user', 'name email').sort({ createdAt: -1 }).lean();
        await Order.updateMany({ is_seen_by_admin: false }, { is_seen_by_admin: true });
        res.status(200).json({ success: true, orders });
    } catch (error) {
        console.error('Get Orders Error:', error);
        res.status(500).json({ success: false, message: 'Error loading orders' });
    }
};

// @route GET /api/admin/orders/:id/items
exports.getOrderItems = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid order id' });
        const order = await Order.findById(req.params.id).populate('items.art', 'title artist_name').lean();
        if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

        const artIds = order.items.map((i) => i.art?._id).filter(Boolean);
        const images = await ArtImage.find({ category: 'Art', art: { $in: artIds } }).sort({ createdAt: 1 }).lean();
        const firstImage = {};
        images.forEach((img) => { firstImage[img.art] ??= img.url; });

        const items = order.items.map((i) => ({
            art_id: i.art?._id,
            title: i.art?.title || i.title,
            artist_name: i.art?.artist_name || '',
            quantity: i.quantity,
            price: i.price,
            image_path: i.art ? firstImage[i.art._id] || '' : ''
        }));
        res.status(200).json({ success: true, items });
    } catch (error) {
        console.error('Get Order Items Error:', error);
        res.status(500).json({ success: false, message: 'Failed to get items' });
    }
};

// @route PUT /api/admin/orders/:id/status  body: { status }
exports.updateOrderStatus = async (req, res) => {
    try {
        const { status } = req.body;
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid order id' });
        if (!STATUSES.includes(status)) return res.status(400).json({ success: false, message: 'Invalid status' });

        const update = { status };
        if (status === 'Delivered') update.delivered_at = new Date();
        const order = await Order.findByIdAndUpdate(req.params.id, update, { new: true });
        if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

        // shortcut: delivery emails not sent yet, port emailService when nodemailer is installed
        res.status(200).json({ success: true, message: 'Status updated successfully', order });
    } catch (error) {
        console.error('Update Order Status Error:', error);
        res.status(500).json({ success: false, message: 'Failed to update status' });
    }
};

// @route GET /api/admin/orders/check-new
exports.checkNewOrders = async (req, res) => {
    try {
        const new_count = await Order.countDocuments({ is_seen_by_admin: false });
        res.status(200).json({ success: true, new_count });
    } catch (error) {
        console.error('Check New Orders Error:', error);
        res.status(500).json({ success: false, new_count: 0 });
    }
};
