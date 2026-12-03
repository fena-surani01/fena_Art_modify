const User = require('../models/User');
const Art = require('../models/Art');

// @route GET /api/artists  (old artists page: name, gender, description, arts count)
exports.getArtists = async (req, res) => {
    try {
        const [artists, counts] = await Promise.all([
            User.find({ role: 'artist' }).select('name gender description').sort({ createdAt: 1 }).lean(),
            Art.aggregate([{ $group: { _id: '$artist_name', count: { $sum: 1 } } }])
        ]);
        // Arts link to artists by name, as in the old MySQL schema
        const countByName = Object.fromEntries(counts.map((c) => [c._id, c.count]));
        res.json({
            success: true,
            artists: artists.map((a) => ({ ...a, arts_count: countByName[a.name] || 0 }))
        });
    } catch (error) {
        console.error('Get Artists Error:', error);
        res.status(500).json({ success: false, message: 'Failed to load artists.' });
    }
};
