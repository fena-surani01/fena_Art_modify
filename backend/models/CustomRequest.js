const mongoose = require('mongoose');

// Old MySQL `custom_requests`
const customRequestSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reference_image: { type: String, default: '' },
    imagekit_file_id: { type: String, default: '' },
    description: { type: String, default: '' },
    size: { type: String, default: '' },
    format: { type: String, default: '' },
    qty: { type: Number, default: 1, min: 1 },
    estimated_price: { type: Number, default: 0 },
    shipping_address: { type: String, default: '' },
    shipping_city: { type: String, default: '' },
    shipping_state: { type: String, default: '' },
    shipping_zip: { type: String, default: '' },
    phone_number: { type: String, default: '' },
    payment_method: { type: String, default: 'COD' },
    payment_status: { type: String, default: 'Pending' },
    status: { type: String, default: 'Pending' },          // admin/customer facing status
    artist_status: { type: String, default: 'Pending' },   // artist work status
    assigned_artist: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    show_in_gallery: { type: Boolean, default: false },    // Happy Customers page
    rating: { type: Number, min: 1, max: 5 },
    customer_review: { type: String, default: '' },
    delivery_date: { type: Date },
    delivery_mail_sent: { type: Boolean, default: false },
    is_seen_by_admin: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('CustomRequest', customRequestSchema);
