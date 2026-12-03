const mongoose = require('mongoose');

// Old MySQL `artist_attendance` + `artist_attendance_logs` (logs embedded).
// `date` is 'YYYY-MM-DD' in UTC, like the old app (formatDate used toISOString).
const STATUSES = ['Present', 'Absent', 'Half Day', 'Leave'];
const ACTIONS = ['Check In', 'Break/Check Out'];

const attendanceSchema = new mongoose.Schema({
    artist: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    status: { type: String, enum: STATUSES, default: 'Present' },
    first_check_in: { type: Date, default: null },
    last_check_in: { type: Date, default: null },     // set while working, null on break
    last_break_time: { type: Date, default: null },   // set while on break
    total_worked_seconds: { type: Number, default: 0 },
    total_break_seconds: { type: Number, default: 0 },
    logs: [{
        _id: false,
        action: { type: String, enum: ACTIONS, required: true },
        time: { type: Date, required: true }
    }]
}, { timestamps: true });

attendanceSchema.index({ artist: 1, date: 1 }, { unique: true });

const Attendance = mongoose.model('Attendance', attendanceSchema);
Attendance.STATUSES = STATUSES;
module.exports = Attendance;
