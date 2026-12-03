const Art = require('../models/Art');
const User = require('../models/User');
const Order = require('../models/Order');
const CustomRequest = require('../models/CustomRequest');
const Review = require('../models/Review');

// Old filters: today | week (last 7 days) | month (this calendar month) | all
const FILTERS = ['today', 'week', 'month', 'all'];
const dateMatch = (filter) => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    if (filter === 'all') return {};
    if (filter === 'week') start.setDate(start.getDate() - 7);
    if (filter === 'month') start.setDate(1);
    return { createdAt: { $gte: start } };
};

// Today's artist attendance block; zeros if the Attendance module is not there yet
const artistAttendanceToday = async () => {
    let Attendance;
    try { Attendance = require('../models/Attendance'); } catch { return { present: 0, on_break: 0, full_leave: 0, half_leave: 0 }; }
    const date = new Date().toISOString().slice(0, 10); // Attendance.date is UTC 'YYYY-MM-DD'
    const [present, on_break, full_leave, half_leave] = await Promise.all([
        Attendance.countDocuments({ date, status: 'Present', last_break_time: null }),
        Attendance.countDocuments({ date, last_break_time: { $ne: null } }),
        Attendance.countDocuments({ date, status: { $in: ['Leave', 'Absent'] } }),
        Attendance.countDocuments({ date, status: 'Half Day' })
    ]);
    return { present, on_break, full_leave, half_leave };
};

// @desc    Dashboard numbers for the selected period (same shape as the old API)
// @route   GET /api/admin/dashboard/stats?filter=today|week|month|all
// @access  Private (Admin, Artist)
exports.getDashboardStats = async (req, res) => {
    try {
        const filter = FILTERS.includes(req.query.filter) ? req.query.filter : 'today';
        const when = dateMatch(filter);

        if (req.user.role === 'artist') {
            const mine = { ...when, assigned_artist: req.user._id };
            // Old app: reviews on arts whose artist_name is this artist's name
            const artIds = await Art.find({ artist_name: req.user.name }).distinct('_id');
            const [total_assigned, pending_requests, working_requests, completed_requests, reviewCount] = await Promise.all([
                CustomRequest.countDocuments(mine),
                CustomRequest.countDocuments({ ...mine, artist_status: { $in: ['Pending', 'Assigned'] } }),
                CustomRequest.countDocuments({ ...mine, artist_status: 'In Progress' }),
                CustomRequest.countDocuments({ ...mine, artist_status: 'Completed' }),
                Review.countDocuments({ ...when, art: { $in: artIds } })
            ]);
            return res.json({
                success: true,
                filter,
                stats: {
                    customRequests: { total_assigned, pending_requests, working_requests, completed_requests },
                    reviews: { count: reviewCount }
                }
            });
        }

        const [
            totalArts, outOfStock, total_orders, pending_orders, delivered_orders, reviewCount,
            total_requests, pending_requests, completed_requests,
            artistTotal, artistOnline, userTotal, userOnline, attendance
        ] = await Promise.all([
            Art.countDocuments(),
            Art.countDocuments({ stock: { $lte: 0 } }),
            Order.countDocuments(when),
            Order.countDocuments({ ...when, status: 'Pending' }),
            Order.countDocuments({ ...when, status: 'Delivered' }),
            Review.countDocuments(when),
            CustomRequest.countDocuments(when),
            CustomRequest.countDocuments({ ...when, status: 'Pending' }),
            CustomRequest.countDocuments({ ...when, status: 'Completed' }),
            User.countDocuments({ role: 'artist' }),
            User.countDocuments({ role: 'artist', is_online: true }),
            User.countDocuments({ role: 'customer' }),
            User.countDocuments({ role: 'customer', is_online: true }),
            artistAttendanceToday()
        ]);

        res.json({
            success: true,
            filter,
            stats: {
                totalArts: { count: totalArts },
                outOfStock, // sidebar "N Out" badge on Art
                orders: { total_orders, pending_orders, delivered_orders },
                reviews: { count: reviewCount },
                customRequests: { total_requests, pending_requests, completed_requests },
                artistLive: { total: artistTotal, online: artistOnline, ...attendance },
                userLive: { total: userTotal, online: userOnline }
            }
        });
    } catch (error) {
        console.error('Dashboard Stats Error:', error);
        res.status(500).json({ success: false, message: 'Failed to load dashboard stats.' });
    }
};
