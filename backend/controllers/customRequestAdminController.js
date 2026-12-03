const mongoose = require('mongoose');
const CustomRequest = require('../models/CustomRequest');
const User = require('../models/User');
const notify = require('../utils/notify');

// Ported from Art/admin/controllers/customRequestController.js
const STATUSES = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
const ARTIST_STATUSES = ['Assigned', 'In Progress', 'Completed'];

const isAdmin = (req) => req.user.role === 'admin';
const adminOnly = (req, res) => {
    if (isAdmin(req)) return false;
    res.status(403).json({ success: false, message: 'Access denied.' });
    return true;
};
const badId = (res, id) => {
    if (mongoose.isValidObjectId(id)) return false;
    res.status(400).json({ success: false, message: 'Invalid request id.' });
    return true;
};
// Display id like old #REQ-12: last 6 hex chars (frontend uses the same)
const reqNo = (id) => String(id).slice(-6).toUpperCase();
const notFound = (res) => res.status(404).json({ success: false, message: 'Custom request not found.' });

// @route   GET /api/admin/custom-requests  (admin: all + artist list, artist: only assigned)
exports.getCustomRequests = async (req, res) => {
    try {
        const filter = isAdmin(req) ? {} : { assigned_artist: req.user._id };
        const requests = await CustomRequest.find(filter)
            .populate('user', 'name email')
            .populate('assigned_artist', 'name email')
            .sort({ createdAt: -1 })
            .lean();

        let artists = [];
        if (isAdmin(req)) {
            artists = await User.find({ role: 'artist' }).select('name email').sort({ name: 1 }).lean();
            // Admin opened the page: clear the sidebar badge (old app cleared its localStorage counter here)
            await CustomRequest.updateMany({ is_seen_by_admin: false }, { is_seen_by_admin: true });
        }

        res.status(200).json({ success: true, requests, artists });
    } catch (error) {
        console.error('Get Custom Requests Error:', error);
        res.status(500).json({ success: false, message: 'Error loading custom requests.' });
    }
};

// @route   PUT /api/admin/custom-requests/:id/status  (admin)
exports.updateStatus = async (req, res) => {
    if (adminOnly(req, res) || badId(res, req.params.id)) return;
    const { status } = req.body;
    if (!STATUSES.includes(status)) {
        return res.status(400).json({ success: false, message: 'Invalid status.' });
    }
    try {
        const request = await CustomRequest.findByIdAndUpdate(req.params.id, { status }, { new: true });
        if (!request) return notFound(res);
        res.status(200).json({ success: true, message: 'Status updated successfully', request });
    } catch (error) {
        console.error('Update Custom Request Status Error:', error);
        res.status(500).json({ success: false, message: 'Database error' });
    }
};

// @route   PUT /api/admin/custom-requests/:id/artist-status  (assigned artist only)
exports.updateArtistStatus = async (req, res) => {
    if (badId(res, req.params.id)) return;
    const { artist_status } = req.body;
    if (!ARTIST_STATUSES.includes(artist_status)) {
        return res.status(400).json({ success: false, message: 'Invalid artist status.' });
    }
    try {
        const request = await CustomRequest.findById(req.params.id);
        if (!request) return notFound(res);
        if (String(request.assigned_artist) !== String(req.user._id)) {
            return res.status(403).json({ success: false, message: 'This request is not assigned to you.' });
        }
        request.artist_status = artist_status;
        await request.save();
        await notify({
            role: 'admin',
            type: 'custom',
            title: 'Artist Status Updated',
            message: `Artist updated the status of Request #REQ-${reqNo(request._id)} to ${artist_status}.`
        });
        res.status(200).json({ success: true, message: 'Artist status updated successfully', request });
    } catch (error) {
        console.error('Update Artist Status Error:', error);
        res.status(500).json({ success: false, message: 'Database error' });
    }
};

// @route   PUT /api/admin/custom-requests/:id/assign  (admin) body: { artist_id }
exports.assignArtist = async (req, res) => {
    if (adminOnly(req, res) || badId(res, req.params.id)) return;
    const { artist_id } = req.body;
    if (!mongoose.isValidObjectId(artist_id)) {
        return res.status(400).json({ success: false, message: 'Please select an artist to assign.' });
    }
    try {
        const artist = await User.exists({ _id: artist_id, role: 'artist' });
        if (!artist) return res.status(404).json({ success: false, message: 'Artist not found.' });

        const request = await CustomRequest.findByIdAndUpdate(
            req.params.id,
            { assigned_artist: artist_id, artist_status: 'Assigned' },
            { new: true }
        );
        if (!request) return notFound(res);

        await notify({
            role: 'artist',
            user: artist_id,
            type: 'custom',
            title: 'New Assignment',
            message: `You have been assigned to custom artwork request #REQ-${reqNo(request._id)}.`
        });
        res.status(200).json({ success: true, message: 'Artist assigned successfully', request });
    } catch (error) {
        console.error('Assign Artist Error:', error);
        res.status(500).json({ success: false, message: 'Database error' });
    }
};

// @route   PUT /api/admin/custom-requests/:id/toggle-gallery  (admin) body: { show_in_gallery }
exports.toggleGallery = async (req, res) => {
    if (adminOnly(req, res) || badId(res, req.params.id)) return;
    try {
        const request = await CustomRequest.findByIdAndUpdate(
            req.params.id,
            { show_in_gallery: Boolean(req.body.show_in_gallery) },
            { new: true }
        );
        if (!request) return notFound(res);
        res.status(200).json({ success: true, message: 'Gallery status updated successfully' });
    } catch (error) {
        console.error('Toggle Gallery Error:', error);
        res.status(500).json({ success: false, message: 'Database error' });
    }
};

// @route   GET /api/admin/custom-requests/check-new  -> { success, new_count } of requests the admin hasn't seen
exports.checkNew = async (req, res) => {
    try {
        const new_count = isAdmin(req) ? await CustomRequest.countDocuments({ is_seen_by_admin: false }) : 0;
        res.status(200).json({ success: true, new_count });
    } catch (error) {
        console.error('Check New Custom Requests Error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};
