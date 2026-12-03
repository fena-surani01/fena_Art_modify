const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Ported from Art/admin/controllers/artistController.js. Artists are Users with role 'artist'.
const GENDERS = ['Male', 'Female'];

const findArtist = (id) =>
    mongoose.isValidObjectId(id) ? User.findOne({ _id: id, role: 'artist' }) : Promise.resolve(null);

// Copies the editable fields from the request body onto the artist document
const applyFields = (artist, body) => {
    artist.name = body.artist_name.trim();
    artist.gender = body.gender;
    artist.email = body.email.trim();
    artist.description = (body.description || '').trim();
    artist.salary = Number(body.salary) || 0;
    artist.join_date = body.join_date || undefined;
};

// Shared input checks; returns an error message or null
const validate = (body, passwordRequired) => {
    const { artist_name, gender, email, password, salary, join_date } = body;
    if (typeof artist_name !== 'string' || !artist_name.trim() || !gender || typeof email !== 'string' || !email.trim()
        || (passwordRequired && (typeof password !== 'string' || !password))) {
        return passwordRequired
            ? 'Artist name, gender, email, and password are required !!'
            : 'Artist name, gender, and email are required';
    }
    if (!GENDERS.includes(gender)) return 'Invalid gender';
    if (password && typeof password !== 'string') return 'Invalid password';
    if (salary !== undefined && salary !== '' && (isNaN(Number(salary)) || Number(salary) < 0)) return 'Salary must be a positive number';
    if (join_date && isNaN(new Date(join_date).getTime())) return 'Invalid join date';
    return null;
};

// Turns save errors into a client-safe response
const handleSaveError = (res, error, label) => {
    if (error.code === 11000) {
        return res.status(400).json({ success: false, message: 'Email is already registered' });
    }
    if (error.name === 'ValidationError') {
        return res.status(400).json({ success: false, message: Object.values(error.errors)[0].message });
    }
    console.error(`${label}:`, error);
    res.status(500).json({ success: false, message: 'Something went wrong' });
};

// @desc    List artists
// @route   GET /api/admin/artists
// @access  Private (Admin)
exports.getArtists = async (req, res) => {
    try {
        const artists = await User.find({ role: 'artist' }).select('-password').sort({ createdAt: 1 });
        res.status(200).json({ success: true, data: artists });
    } catch (error) {
        console.error('Get Artists Error:', error);
        res.status(500).json({ success: false, message: 'Something went wrong' });
    }
};

// @desc    Get one artist
// @route   GET /api/admin/artists/:id
// @access  Private (Admin)
exports.getArtist = async (req, res) => {
    try {
        const artist = await findArtist(req.params.id);
        if (!artist) return res.status(404).json({ success: false, message: 'Artist not found' });
        res.status(200).json({ success: true, data: artist });
    } catch (error) {
        console.error('Get Artist Error:', error);
        res.status(500).json({ success: false, message: 'Something went wrong' });
    }
};

// @desc    Add artist
// @route   POST /api/admin/artists
// @access  Private (Admin)
exports.addArtist = async (req, res) => {
    const message = validate(req.body, true);
    if (message) return res.status(400).json({ success: false, message });

    try {
        const artist = new User({ role: 'artist', password: req.body.password });
        applyFields(artist, req.body);
        await artist.save(); // pre-save hook hashes the password
        res.status(201).json({ success: true, message: 'Artist added successfully' });
    } catch (error) {
        handleSaveError(res, error, 'Add Artist Error');
    }
};

// @desc    Update artist (blank password keeps the old one)
// @route   PUT /api/admin/artists/:id
// @access  Private (Admin)
exports.updateArtist = async (req, res) => {
    const message = validate(req.body, false);
    if (message) return res.status(400).json({ success: false, message });

    try {
        const artist = await findArtist(req.params.id);
        if (!artist) return res.status(404).json({ success: false, message: 'Artist not found' });

        applyFields(artist, req.body);
        if (req.body.password) artist.password = req.body.password;
        await artist.save();
        res.status(200).json({ success: true, message: 'Artist updated successfully' });
    } catch (error) {
        handleSaveError(res, error, 'Update Artist Error');
    }
};

// @desc    Delete artist
// @route   DELETE /api/admin/artists/:id
// @access  Private (Admin)
exports.deleteArtist = async (req, res) => {
    try {
        const artist = await findArtist(req.params.id);
        if (!artist) return res.status(404).json({ success: false, message: 'Artist not found' });
        await artist.deleteOne();
        res.status(200).json({ success: true, message: 'Artist Deleted Successfully' });
    } catch (error) {
        console.error('Delete Artist Error:', error);
        res.status(500).json({ success: false, message: 'Something went wrong' });
    }
};

// @desc    Admin signs in as an artist (old app swapped the session; here we issue the artist's JWT)
// @route   POST /api/admin/artists/:id/login-as
// @access  Private (Admin)
exports.loginAsArtist = async (req, res) => {
    try {
        const artist = await findArtist(req.params.id);
        if (!artist) return res.status(404).json({ success: false, message: 'Failed to login as artist' });

        const token = jwt.sign(
            { id: artist._id, role: artist.role, email: artist.email },
            process.env.JWT_SECRET || 'fenaria_super_secret_jwt_key_2026_art_studio',
            { expiresIn: '7d' }
        );
        res.status(200).json({ success: true, message: 'Logged in as artist successfully', token, user: artist });
    } catch (error) {
        console.error('Login As Artist Error:', error);
        res.status(500).json({ success: false, message: 'Failed to login as artist' });
    }
};
