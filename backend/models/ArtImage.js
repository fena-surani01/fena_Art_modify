const mongoose = require('mongoose');

// Old MySQL `art_images`: an image belongs to an Art or to a Custom Art request
const artImageSchema = new mongoose.Schema({
    category: { type: String, enum: ['Art', 'Custom Art'], default: 'Art' },
    art: { type: mongoose.Schema.Types.ObjectId, ref: 'Art' },
    custom_request: { type: mongoose.Schema.Types.ObjectId, ref: 'CustomRequest' },
    url: { type: String, required: true },
    file_id: { type: String, default: '' } // ImageKit fileId, needed to delete the file
}, { timestamps: true });

module.exports = mongoose.model('ArtImage', artImageSchema);
