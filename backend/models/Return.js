const mongoose = require('mongoose');

// Old MySQL `returns`
const returnSchema = new mongoose.Schema({
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reason: { type: String, required: true },
    other_reason: { type: String, default: '' },
    status: { type: String, default: 'Pending' }, // Pending | Approved | Rejected | Picked Up | Refunded
    estimated_pickup: { type: Date },
    is_seen_by_admin: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('Return', returnSchema);
