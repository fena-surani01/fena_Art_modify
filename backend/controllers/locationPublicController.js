const { State, City } = require('../models/Location');

// @desc    Active states, each with its active cities (checkout + custom art dropdowns)
// @route   GET /api/locations
// @access  Private
exports.getLocations = async (req, res) => {
    try {
        const states = await State.find({ is_active: true }).sort({ state_name: 1 }).select('state_name').lean();
        const cities = await City.find({ is_active: true, state: { $in: states.map((s) => s._id) } })
            .sort({ city_name: 1 }).select('state city_name').lean();
        res.json({
            success: true,
            states: states.map((s) => ({
                _id: s._id,
                state_name: s.state_name,
                cities: cities.filter((c) => String(c.state) === String(s._id)).map(({ _id, city_name }) => ({ _id, city_name }))
            }))
        });
    } catch (error) {
        console.error('Get Locations Error:', error);
        res.status(500).json({ success: false, message: 'Failed to load locations.' });
    }
};
