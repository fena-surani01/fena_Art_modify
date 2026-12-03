const mongoose = require('mongoose');

// Old MySQL `notifications`. Admin notifications have no `user` (old app used user_id = 0)
const notificationSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    role: { type: String, enum: ['admin', 'artist'], required: true },
    title: { type: String, required: true },
    message: { type: String, default: '' },
    // Drives the colour/icon in the admin bell
    type: { type: String, enum: ['order', 'cancel', 'stock', 'return', 'custom', 'review', 'info'], default: 'info' },
    is_read: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('Notification', notificationSchema);
