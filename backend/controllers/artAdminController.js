const mongoose = require('mongoose');
const Art = require('../models/Art');
const ArtImage = require('../models/ArtImage');
const User = require('../models/User');
const { deleteImage } = require('../utils/imagekit');

// Ported from Art/admin/controllers/artController.js
const isId = (id) => mongoose.Types.ObjectId.isValid(id);

// Same required fields as the old add/edit forms; returns { error } or { data }
const readArt = (body) => {
    const { title, description, category, art_type, artist_name, price, art_size, stock } = body;
    const str = (v) => (typeof v === 'string' ? v.trim() : '');

    if (!str(title) || !str(category) || !str(art_type) || !str(artist_name) || price === '' || price == null || !str(art_size)) {
        return { error: 'Required fields are missing' };
    }
    const priceNum = Number(price);
    if (!Number.isFinite(priceNum) || priceNum < 0) return { error: 'Price must be a number of 0 or more' };

    // Empty stock defaults to 1 like the old page; 0 is allowed (out of stock)
    const stockNum = stock === '' || stock == null ? 1 : Number(stock);
    if (!Number.isInteger(stockNum) || stockNum < 0) return { error: 'Stock must be a whole number of 0 or more' };

    return {
        data: {
            title: str(title), description: str(description), category: str(category), art_type: str(art_type),
            artist_name: str(artist_name), price: priceNum, art_size: str(art_size), stock: stockNum
        }
    };
};

// @desc    All arts, newest first
// @route   GET /api/admin/arts
// @access  Private (Admin)
exports.getArts = async (req, res) => {
    try {
        const arts = await Art.find().sort({ createdAt: -1 }).lean();
        res.status(200).json({ success: true, arts });
    } catch (error) {
        console.error('Admin Get Arts Error:', error);
        res.status(500).json({ success: false, message: 'Failed to load arts.' });
    }
};

// @desc    Artist names for the Artist dropdown
// @route   GET /api/admin/arts/artists
// @access  Private (Admin)
exports.getArtistOptions = async (req, res) => {
    try {
        const artists = await User.find({ role: 'artist' }).select('name').sort({ name: 1 }).lean();
        res.status(200).json({ success: true, artists: artists.map((a) => a.name) });
    } catch (error) {
        console.error('Get Artist Options Error:', error);
        res.status(500).json({ success: false, message: 'Failed to load artists.' });
    }
};

// @route   GET /api/admin/arts/:id
exports.getArt = async (req, res) => {
    try {
        if (!isId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid art id' });
        const art = await Art.findById(req.params.id).lean();
        if (!art) return res.status(404).json({ success: false, message: 'Art not found' });
        res.status(200).json({ success: true, art });
    } catch (error) {
        console.error('Get Art Error:', error);
        res.status(500).json({ success: false, message: 'Failed to load art.' });
    }
};

// @route   POST /api/admin/arts
exports.addArt = async (req, res) => {
    try {
        const { error, data } = readArt(req.body);
        if (error) return res.status(400).json({ success: false, message: error });
        const art = await Art.create(data);
        res.status(201).json({ success: true, message: 'Art added successfully', art });
    } catch (error) {
        console.error('Add Art Error:', error);
        res.status(500).json({ success: false, message: 'Failed to add art.' });
    }
};

// @route   PUT /api/admin/arts/:id
exports.updateArt = async (req, res) => {
    try {
        if (!isId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid art id' });
        const { error, data } = readArt(req.body);
        if (error) return res.status(400).json({ success: false, message: error });
        const art = await Art.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true });
        if (!art) return res.status(404).json({ success: false, message: 'Art not found' });
        res.status(200).json({ success: true, message: 'Art updated successfully', art });
    } catch (error) {
        console.error('Update Art Error:', error);
        res.status(500).json({ success: false, message: 'Failed to update art.' });
    }
};

// @desc    Delete an art plus its images (DB + ImageKit)
// @route   DELETE /api/admin/arts/:id
exports.deleteArt = async (req, res) => {
    try {
        if (!isId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid art id' });
        const art = await Art.findByIdAndDelete(req.params.id);
        if (!art) return res.status(404).json({ success: false, message: 'Art not found' });

        const images = await ArtImage.find({ art: art._id }).select('file_id').lean();
        await ArtImage.deleteMany({ art: art._id });
        await Promise.all(images.map((img) => deleteImage(img.file_id))); // best effort, never throws

        res.status(200).json({ success: true, message: 'Art deleted successfully' });
    } catch (error) {
        console.error('Delete Art Error:', error);
        res.status(500).json({ success: false, message: 'Failed to delete art.' });
    }
};
