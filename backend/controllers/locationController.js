const mongoose = require('mongoose');
const { State, City } = require('../models/Location');

const fail = (res, label, error) => {
    console.error(`${label} Error:`, error);
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
};
const badId = (id) => !mongoose.isValidObjectId(id);

// ---- STATES ----

// @route GET /api/admin/locations/states
exports.getStates = async (req, res) => {
    try {
        const states = await State.find().sort({ state_name: 1 });
        res.json({ success: true, states });
    } catch (error) { fail(res, 'Get States', error); }
};

// @route POST /api/admin/locations/states
exports.addState = async (req, res) => {
    try {
        const state_name = String(req.body.state_name || '').trim();
        if (!state_name) return res.status(400).json({ success: false, message: 'State name is required.' });
        // Case-insensitive duplicate check (unique index alone is case-sensitive)
        const exists = await State.findOne({ state_name }).collation({ locale: 'en', strength: 2 });
        if (exists) return res.status(400).json({ success: false, message: 'State already exists.' });
        const state = await State.create({ state_name });
        res.status(201).json({ success: true, message: 'State added successfully', state });
    } catch (error) {
        if (error.code === 11000) return res.status(400).json({ success: false, message: 'State already exists.' });
        fail(res, 'Add State', error);
    }
};

// @route PUT /api/admin/locations/states/:id/toggle
exports.toggleState = async (req, res) => {
    try {
        if (badId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid state id.' });
        const state = await State.findById(req.params.id);
        if (!state) return res.status(404).json({ success: false, message: 'State not found.' });
        state.is_active = !state.is_active;
        await state.save();
        res.json({ success: true, message: 'State status updated successfully', is_active: state.is_active });
    } catch (error) { fail(res, 'Toggle State', error); }
};

// @route DELETE /api/admin/locations/states/:id  (also deletes its cities)
exports.deleteState = async (req, res) => {
    try {
        if (badId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid state id.' });
        const state = await State.findByIdAndDelete(req.params.id);
        if (!state) return res.status(404).json({ success: false, message: 'State not found.' });
        await City.deleteMany({ state: state._id });
        res.json({ success: true, message: 'State deleted successfully' });
    } catch (error) { fail(res, 'Delete State', error); }
};

// ---- CITIES ----

// @route GET /api/admin/locations/cities
exports.getCities = async (req, res) => {
    try {
        const cities = await City.find().populate('state', 'state_name is_active').lean();
        // Old order: state name, then city name
        cities.sort((a, b) => (a.state?.state_name || '').localeCompare(b.state?.state_name || '')
            || a.city_name.localeCompare(b.city_name));
        res.json({ success: true, cities });
    } catch (error) { fail(res, 'Get Cities', error); }
};

// @route POST /api/admin/locations/cities  body: { state_id, city_name }
exports.addCity = async (req, res) => {
    try {
        const { state_id } = req.body;
        const city_name = String(req.body.city_name || '').trim();
        if (!city_name || badId(state_id)) return res.status(400).json({ success: false, message: 'State and city name are required.' });
        if (!(await State.exists({ _id: state_id }))) return res.status(400).json({ success: false, message: 'State not found.' });
        const exists = await City.findOne({ state: state_id, city_name }).collation({ locale: 'en', strength: 2 });
        if (exists) return res.status(400).json({ success: false, message: 'City already exists in this state.' });
        const city = await City.create({ state: state_id, city_name });
        res.status(201).json({ success: true, message: 'City added successfully', city });
    } catch (error) {
        if (error.code === 11000) return res.status(400).json({ success: false, message: 'City already exists in this state.' });
        fail(res, 'Add City', error);
    }
};

// @route PUT /api/admin/locations/cities/:id/toggle
exports.toggleCity = async (req, res) => {
    try {
        if (badId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid city id.' });
        const city = await City.findById(req.params.id);
        if (!city) return res.status(404).json({ success: false, message: 'City not found.' });
        city.is_active = !city.is_active;
        await city.save();
        res.json({ success: true, message: 'City status updated successfully', is_active: city.is_active });
    } catch (error) { fail(res, 'Toggle City', error); }
};

// @route DELETE /api/admin/locations/cities/:id
exports.deleteCity = async (req, res) => {
    try {
        if (badId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid city id.' });
        const city = await City.findByIdAndDelete(req.params.id);
        if (!city) return res.status(404).json({ success: false, message: 'City not found.' });
        res.json({ success: true, message: 'City deleted successfully' });
    } catch (error) { fail(res, 'Delete City', error); }
};
