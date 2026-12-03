const mongoose = require('mongoose');
const Notification = require('../models/Notification');

// Ported from Art/admin/controllers/notificationController.js
// Admin notifications are shared (role 'admin', no user); artist ones belong to that artist.
const ownerFilter = (req) => req.user.role === 'artist'
    ? { role: 'artist', user: req.user._id }
    : { role: 'admin' };

// @route   GET /api/admin/notifications  (unread, newest first)
exports.getNotifications = async (req, res) => {
    try {
        const notifications = await Notification.find({ ...ownerFilter(req), is_read: false })
            .sort({ createdAt: -1 })
            .lean();
        res.status(200).json({ success: true, notifications });
    } catch (error) {
        console.error('Get Notifications Error:', error);
        res.status(500).json({ success: false, message: 'Error loading notifications.' });
    }
};

// @route   POST /api/admin/notifications/:id/read
exports.markAsRead = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ success: false, message: 'Invalid notification id.' });
    }
    try {
        const result = await Notification.updateOne({ _id: req.params.id, ...ownerFilter(req) }, { is_read: true });
        if (!result.matchedCount) {
            return res.status(404).json({ success: false, message: 'Notification not found.' });
        }
        res.status(200).json({ success: true });
    } catch (error) {
        console.error('Mark Notification Read Error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

// @route   POST /api/admin/notifications/read-all
exports.markAllAsRead = async (req, res) => {
    try {
        await Notification.updateMany({ ...ownerFilter(req), is_read: false }, { is_read: true });
        res.status(200).json({ success: true });
    } catch (error) {
        console.error('Mark All Notifications Read Error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};
