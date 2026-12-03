const mongoose = require('mongoose');
const Attendance = require('../models/Attendance');
const User = require('../models/User');

// Ported from Art/admin/controllers/attendanceController.js + models/attendanceModel.js.
// Business day is UTC, same as the old formatDate() (toISOString).
const today = () => new Date().toISOString().slice(0, 10);
const isValidDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s)
    && !Number.isNaN(Date.parse(`${s}T00:00:00Z`))
    && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;
const secondsSince = (d, now) => Math.max(0, Math.floor((now - d) / 1000));

// Monday..Sunday dates of the week containing `dateStr`
const weekDates = (dateStr) => {
    const d = new Date(`${dateStr}T00:00:00Z`);
    const day = d.getUTCDay();
    d.setUTCDate(d.getUTCDate() - day + (day === 0 ? -6 : 1));
    return Array.from({ length: 7 }, (_, i) => {
        const n = new Date(d);
        n.setUTCDate(d.getUTCDate() + i);
        return n.toISOString().slice(0, 10);
    });
};

// @route POST /api/admin/attendance/check-in   (artist)
exports.checkIn = async (req, res) => {
    try {
        const now = new Date();
        const filter = { artist: req.user._id, date: today() };
        let existing;
        try {
            // Atomic first check-in of the day: returns null when the doc was just inserted
            existing = await Attendance.findOneAndUpdate(filter, {
                $setOnInsert: { status: 'Present', first_check_in: now, last_check_in: now, logs: [{ action: 'Check In', time: now }] }
            }, { upsert: true, new: false });
        } catch (err) {
            if (err.code !== 11000) throw err; // lost an upsert race: the doc exists now
            existing = await Attendance.findOne(filter);
        }
        if (!existing) return res.json({ success: true, message: 'Checked in successfully!' });
        if (existing.last_check_in) return res.json({ success: false, message: 'You have already checked in today.' });

        // Back from break: add break time. Filter on current state so a double click only applies once.
        const breakSecs = existing.last_break_time ? secondsSince(existing.last_break_time, now) : 0;
        const result = await Attendance.updateOne(
            { _id: existing._id, last_check_in: null, last_break_time: existing.last_break_time },
            {
                $set: { last_check_in: now, last_break_time: null },
                $inc: { total_break_seconds: breakSecs },
                $push: { logs: { action: 'Check In', time: now } }
            }
        );
        if (result.modifiedCount === 0) return res.json({ success: false, message: 'You have already checked in today.' });
        res.json({ success: true, message: 'Checked in successfully!' });
    } catch (error) {
        console.error('Attendance Check-In Error:', error);
        res.status(500).json({ success: false, message: 'Database error' });
    }
};

// @route POST /api/admin/attendance/check-out   (artist; "Take a Break")
exports.checkOut = async (req, res) => {
    try {
        const now = new Date();
        const existing = await Attendance.findOne({ artist: req.user._id, date: today() });
        if (!existing || !existing.last_check_in) {
            return res.status(400).json({ success: false, message: 'Not currently checked in.' });
        }
        const result = await Attendance.updateOne(
            { _id: existing._id, last_check_in: existing.last_check_in },
            {
                $set: { last_check_in: null, last_break_time: now },
                $inc: { total_worked_seconds: secondsSince(existing.last_check_in, now) },
                $push: { logs: { action: 'Break/Check Out', time: now } }
            }
        );
        if (result.modifiedCount === 0) return res.json({ success: false, message: 'You have already checked out today.' });
        res.json({ success: true, message: 'Checked out successfully!' });
    } catch (error) {
        console.error('Attendance Check-Out Error:', error);
        res.status(500).json({ success: false, message: 'Database error' });
    }
};

// @route POST /api/admin/attendance/leave   (artist) body: { type: 'half' | 'full' }
exports.requestLeave = async (req, res) => {
    try {
        const { type } = req.body;
        if (!['half', 'full'].includes(type)) {
            return res.status(400).json({ success: false, message: 'Invalid leave type.' });
        }
        const status = type === 'half' ? 'Half Day' : 'Leave';
        const $set = { status };
        if (status === 'Leave') $set.last_check_in = null;
        await Attendance.updateOne({ artist: req.user._id, date: today() }, { $set }, { upsert: true });
        res.json({ success: true, message: 'Status marked successfully!' });
    } catch (error) {
        console.error('Attendance Leave Error:', error);
        res.status(500).json({ success: false, message: 'Database error' });
    }
};

// @route GET /api/admin/attendance/live-status   (artist) -> today's record or null
exports.getLiveStatus = async (req, res) => {
    try {
        const record = await Attendance.findOne({ artist: req.user._id, date: today() }).lean();
        res.json({ success: true, record });
    } catch (error) {
        console.error('Attendance Live Status Error:', error);
        res.status(500).json({ success: false });
    }
};

// @route GET /api/admin/attendance/weekly?date=YYYY-MM-DD   (artist, own Mon-Sun week)
exports.getArtistWeeklyData = async (req, res) => {
    try {
        const filterDate = req.query.date || today();
        if (!isValidDate(filterDate)) return res.status(400).json({ success: false, message: 'Invalid date.' });

        const dates = weekDates(filterDate);
        const records = await Attendance.find({ artist: req.user._id, date: { $gte: dates[0], $lte: dates[6] } }).lean();
        const byDate = Object.fromEntries(records.map((r) => [r.date, r]));
        const todayStr = today();
        // Days without a record: past = Absent, today/future = Upcoming (old behaviour)
        const fullWeek = dates.map((d) => byDate[d] || {
            date: d, status: d < todayStr ? 'Absent' : 'Upcoming', total_worked_seconds: 0
        });
        res.json({ success: true, records: fullWeek });
    } catch (error) {
        console.error('Attendance Weekly Error:', error);
        res.status(500).json({ success: false });
    }
};

// @route GET /api/admin/attendance/daily?date=YYYY-MM-DD   (admin, all artists' records for a day)
exports.getAdminDailyData = async (req, res) => {
    try {
        const filterDate = req.query.date || today();
        if (!isValidDate(filterDate)) return res.status(400).json({ success: false, message: 'Invalid date.' });

        const [artists, records] = await Promise.all([
            User.find({ role: 'artist' }).select('name').sort({ name: 1 }).lean(),
            Attendance.find({ date: filterDate }).populate('artist', 'name').lean()
        ]);
        const count = (statuses) => records.filter((r) => statuses.includes(r.status)).length;
        const overview = {
            total_artists: artists.length,
            present_count: count(['Present']),
            absent_count: count(['Absent', 'Leave']),
            half_day_count: count(['Half Day'])
        };
        const rows = records
            .filter((r) => r.artist) // skip records of deleted artists
            .map((r) => ({ ...r, artist_id: r.artist._id, artist_name: r.artist.name }))
            .sort((a, b) => a.artist_name.localeCompare(b.artist_name));
        res.json({ success: true, overview, records: rows, artists });
    } catch (error) {
        console.error('Attendance Daily Error:', error);
        res.status(500).json({ success: false });
    }
};

// @route PUT /api/admin/attendance/update-status   (admin) body: { artist_id, date, status }
exports.adminUpdateStatus = async (req, res) => {
    try {
        const { artist_id, date, status } = req.body;
        if (!artist_id || !date || !status) {
            return res.status(400).json({ success: false, message: 'Missing required fields' });
        }
        if (!mongoose.isValidObjectId(artist_id) || !isValidDate(date) || !Attendance.STATUSES.includes(status)) {
            return res.status(400).json({ success: false, message: 'Invalid artist, date or status.' });
        }
        if (!(await User.exists({ _id: artist_id, role: 'artist' }))) {
            return res.status(400).json({ success: false, message: 'Artist not found.' });
        }
        const $set = { status };
        if (status === 'Leave' || status === 'Absent') $set.last_check_in = null;
        await Attendance.updateOne({ artist: artist_id, date }, { $set }, { upsert: true });
        res.json({ success: true, message: 'Attendance status updated!' });
    } catch (error) {
        console.error('Attendance Update Status Error:', error);
        res.status(500).json({ success: false, message: 'Database error' });
    }
};
