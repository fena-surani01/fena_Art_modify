const mongoose = require('mongoose');

// Old MySQL `cart`: one row per user + art with a quantity
const cartSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    art: { type: mongoose.Schema.Types.ObjectId, ref: 'Art', required: true },
    quantity: { type: Number, default: 1, min: 1 }
}, { timestamps: true });
cartSchema.index({ user: 1, art: 1 }, { unique: true });

module.exports = mongoose.model('Cart', cartSchema);
