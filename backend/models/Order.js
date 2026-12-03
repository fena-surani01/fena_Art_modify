const mongoose = require('mongoose');

// Old MySQL `orders` + `order_items` (items embedded)
const orderItemSchema = new mongoose.Schema({
    art: { type: mongoose.Schema.Types.ObjectId, ref: 'Art', required: true },
    title: { type: String, default: '' }, // snapshot at order time
    quantity: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true, min: 0 } // unit price at order time
}, { _id: false });

const orderSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    items: { type: [orderItemSchema], default: [] },
    total_amount: { type: Number, required: true, min: 0 },
    // Pending | Processing | Shipped | Delivered | Cancelled | Return Requested | Returned
    status: { type: String, default: 'Pending' },
    shipping_address: { type: String, default: '' },
    shipping_city: { type: String, default: '' },
    shipping_state: { type: String, default: '' },
    shipping_zip: { type: String, default: '' },
    phone_number: { type: String, default: '' },
    payment_method: { type: String, default: 'COD' },
    payment_status: { type: String, default: 'Pending' },
    delivery_date: { type: Date },
    delivered_at: { type: Date },
    delivery_mail_sent: { type: Boolean, default: false },
    is_seen_by_admin: { type: Boolean, default: false } // drives the sidebar "new" badge
}, { timestamps: true });

module.exports = mongoose.model('Order', orderSchema);
