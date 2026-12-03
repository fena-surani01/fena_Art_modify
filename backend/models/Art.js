const mongoose = require('mongoose');

// Mirrors the old MySQL `arts` table; images live in the ArtImage collection (old `art_images`).
const artSchema = new mongoose.Schema({
    title: { type: String, required: [true, 'Title is required'], trim: true },
    description: { type: String, trim: true, default: '' },
    category: { type: String, trim: true, default: '' },
    art_type: { type: String, trim: true, default: '' },
    artist_name: { type: String, trim: true, default: '' },
    price: { type: Number, required: [true, 'Price is required'], min: 0 },
    art_size: { type: String, trim: true, default: '' },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    total_reviews: { type: Number, default: 0 },
    stock: { type: Number, default: 1, min: 0 }
}, { timestamps: true });

module.exports = mongoose.model('Art', artSchema);
