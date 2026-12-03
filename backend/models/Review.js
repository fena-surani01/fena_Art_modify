const mongoose = require('mongoose');

// Old MySQL `reviews`: shown on the shop only after admin approval
const reviewSchema = new mongoose.Schema({
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
    art: { type: mongoose.Schema.Types.ObjectId, ref: 'Art' },
    custom_request: { type: mongoose.Schema.Types.ObjectId, ref: 'CustomRequest' },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: '' },
    is_approved: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('Review', reviewSchema);
