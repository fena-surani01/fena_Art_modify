const mongoose = require('mongoose');
const Art = require('../models/Art');
const ArtImage = require('../models/ArtImage');
const CustomRequest = require('../models/CustomRequest');
const { uploadImage, deleteImage } = require('../utils/imagekit');

// Ported from Art/admin/controllers/artImageController.js
const isId = (id) => mongoose.Types.ObjectId.isValid(id);

// Category + the Art / Custom Art request it belongs to. Returns { status, error } or { data }
const readTarget = async ({ category, art, custom_request }) => {
    if (category === 'Art') {
        if (!art) return { status: 400, error: 'Please select an Art' };
        if (!isId(art)) return { status: 400, error: 'Invalid art id' };
        if (!(await Art.exists({ _id: art }))) return { status: 404, error: 'Art not found' };
        return { data: { category, art, custom_request: undefined } };
    }
    if (category === 'Custom Art') {
        if (!custom_request) return { status: 400, error: 'Please select a Custom Art request' };
        if (!isId(custom_request)) return { status: 400, error: 'Invalid custom request id' };
        if (!(await CustomRequest.exists({ _id: custom_request }))) return { status: 404, error: 'Custom Art request not found' };
        return { data: { category, custom_request, art: undefined } };
    }
    return { status: 400, error: 'Please select an Art Category' };
};

// uploadImage throws status 400 for a bad type/size; anything else is a server error
const sendUploadError = (res, error, label) => {
    if (error.status === 400) return res.status(400).json({ success: false, message: error.message });
    console.error(label, error);
    res.status(500).json({ success: false, message: 'Image upload failed.' });
};

const populateImage = (query) => query
    .populate('art', 'title')
    .populate({ path: 'custom_request', select: 'user', populate: { path: 'user', select: 'name' } });

// @desc    Dropdown options: arts and custom requests (with customer name)
// @route   GET /api/admin/art-images/options
// @access  Private (Admin)
exports.getOptions = async (req, res) => {
    try {
        const [arts, requests] = await Promise.all([
            Art.find().select('title').sort({ createdAt: -1 }).lean(),
            CustomRequest.find().select('user').populate('user', 'name').sort({ createdAt: -1 }).lean()
        ]);
        res.status(200).json({
            success: true,
            arts,
            customRequests: requests.map((r) => ({ _id: r._id, customer_name: r.user?.name || 'Customer' }))
        });
    } catch (error) {
        console.error('Art Image Options Error:', error);
        res.status(500).json({ success: false, message: 'Failed to load options.' });
    }
};

// @route   GET /api/admin/art-images
exports.getArtImages = async (req, res) => {
    try {
        const images = await populateImage(ArtImage.find().sort({ createdAt: -1 })).lean();
        res.status(200).json({ success: true, images });
    } catch (error) {
        console.error('Get Art Images Error:', error);
        res.status(500).json({ success: false, message: 'Failed to load images.' });
    }
};

// @route   GET /api/admin/art-images/:id
exports.getArtImage = async (req, res) => {
    try {
        if (!isId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid image id' });
        const image = await ArtImage.findById(req.params.id).lean();
        if (!image) return res.status(404).json({ success: false, message: 'Image not found' });
        res.status(200).json({ success: true, image });
    } catch (error) {
        console.error('Get Art Image Error:', error);
        res.status(500).json({ success: false, message: 'Failed to load image.' });
    }
};

// @desc    Add one or many images. Body: { category, art | custom_request, images: [dataUrl] }
// @route   POST /api/admin/art-images
exports.addArtImages = async (req, res) => {
    const uploaded = [];
    try {
        const { status, error, data } = await readTarget(req.body);
        if (error) return res.status(status).json({ success: false, message: error });

        const { images } = req.body;
        if (!Array.isArray(images) || images.length === 0) {
            return res.status(400).json({ success: false, message: 'Please select images' });
        }

        // One at a time so a bad file stops the batch before more are uploaded
        for (const file of images) {
            uploaded.push(await uploadImage(file, 'art-image'));
        }
        await ArtImage.insertMany(uploaded.map((u) => ({ ...data, url: u.url, file_id: u.fileId })));
        res.status(201).json({ success: true, message: 'Images added successfully' });
    } catch (error) {
        // Don't leave orphan files on ImageKit when the batch fails
        await Promise.all(uploaded.map((u) => deleteImage(u.fileId)));
        sendUploadError(res, error, 'Add Art Images Error:');
    }
};

// @desc    Change category/target and optionally replace the image ({ image: dataUrl })
// @route   PUT /api/admin/art-images/:id
exports.updateArtImage = async (req, res) => {
    let uploaded;
    try {
        if (!isId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid image id' });
        const { status, error, data } = await readTarget(req.body);
        if (error) return res.status(status).json({ success: false, message: error });

        const image = await ArtImage.findById(req.params.id);
        if (!image) return res.status(404).json({ success: false, message: 'Image not found' });

        const oldFileId = image.file_id;
        if (req.body.image) {
            uploaded = await uploadImage(req.body.image, 'art-image');
            image.url = uploaded.url;
            image.file_id = uploaded.fileId;
        }
        image.set(data);
        await image.save();

        if (uploaded) await deleteImage(oldFileId);
        res.status(200).json({ success: true, message: 'Image updated successfully' });
    } catch (error) {
        if (uploaded) await deleteImage(uploaded.fileId);
        sendUploadError(res, error, 'Update Art Image Error:');
    }
};

// @route   DELETE /api/admin/art-images/:id
exports.deleteArtImage = async (req, res) => {
    try {
        if (!isId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid image id' });
        const image = await ArtImage.findByIdAndDelete(req.params.id);
        if (!image) return res.status(404).json({ success: false, message: 'Image not found' });
        await deleteImage(image.file_id);
        res.status(200).json({ success: true, message: 'Image deleted successfully' });
    } catch (error) {
        console.error('Delete Art Image Error:', error);
        res.status(500).json({ success: false, message: 'Failed to delete image.' });
    }
};
