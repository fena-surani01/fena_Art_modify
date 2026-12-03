const mongoose = require('mongoose');
const Return = require('../models/Return');

// Ported from Art/admin/controllers/returnController.js
const STATUSES = ['Pending', 'Approved', 'Picked Up', 'Refunded', 'Rejected'];

// @route GET /api/admin/returns  (opening the page marks all returns as seen)
exports.getReturns = async (req, res) => {
    try {
        const returns = await Return.find()
            .populate('user', 'name email')
            .populate('order', 'phone_number total_amount status')
            .sort({ createdAt: -1 })
            .lean();
        await Return.updateMany({ is_seen_by_admin: false }, { is_seen_by_admin: true });
        res.status(200).json({ success: true, returns });
    } catch (error) {
        console.error('Get Returns Error:', error);
        res.status(500).json({ success: false, message: 'Error loading returns' });
    }
};

// @route PUT /api/admin/returns/:id/status  body: { status }
// Old code only updated the return row; the order status is left as is.
exports.updateReturnStatus = async (req, res) => {
    try {
        const { status } = req.body;
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid return id' });
        if (!STATUSES.includes(status)) return res.status(400).json({ success: false, message: 'Invalid status' });

        const ret = await Return.findByIdAndUpdate(req.params.id, { status }, { new: true });
        if (!ret) return res.status(404).json({ success: false, message: 'Return not found' });
        res.status(200).json({ success: true, message: 'Status updated successfully', return: ret });
    } catch (error) {
        console.error('Update Return Status Error:', error);
        res.status(500).json({ success: false, message: 'Database error' });
    }
};

// @route GET /api/admin/returns/check-new
exports.checkNewReturns = async (req, res) => {
    try {
        const new_count = await Return.countDocuments({ is_seen_by_admin: false });
        res.status(200).json({ success: true, new_count });
    } catch (error) {
        console.error('Check New Returns Error:', error);
        res.status(500).json({ success: false, new_count: 0 });
    }
};
