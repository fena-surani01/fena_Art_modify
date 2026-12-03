const CustomRequest = require('../models/CustomRequest');
const ArtImage = require('../models/ArtImage');

// @route GET /api/happy-customers  (custom requests the admin marked show_in_gallery)
exports.getHappyCustomers = async (req, res) => {
    try {
        const requests = await CustomRequest.find({ show_in_gallery: true })
            .select('reference_image size format qty estimated_price rating customer_review createdAt user assigned_artist')
            .populate('user', 'name')
            .populate('assigned_artist', 'name')
            .sort({ createdAt: -1 })
            .lean();

        const images = await ArtImage.find({ category: 'Custom Art', custom_request: { $in: requests.map((r) => r._id) } })
            .sort({ createdAt: 1 }).lean();
        const imagesByRequest = {};
        images.forEach((img) => {
            const key = String(img.custom_request);
            (imagesByRequest[key] = imagesByRequest[key] || []).push(img.url);
        });

        res.json({
            success: true,
            customers: requests.map(({ user, assigned_artist, ...r }) => ({
                ...r,
                customer_name: (user?.name || 'Customer').trim().split(/\s+/)[0], // first name only
                artist_name: assigned_artist?.name || '',
                gallery_images: imagesByRequest[String(r._id)] || []
            }))
        });
    } catch (error) {
        console.error('Get Happy Customers Error:', error);
        res.status(500).json({ success: false, message: 'Failed to load gallery.' });
    }
};
