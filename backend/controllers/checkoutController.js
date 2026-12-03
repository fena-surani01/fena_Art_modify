const Art = require('../models/Art');
const Cart = require('../models/Cart');
const Order = require('../models/Order');
const User = require('../models/User');
const { State, City } = require('../models/Location');
const notify = require('../utils/notify');
const { getCartDetails } = require('./cartController');

const SHIPPING_FIELDS = ['phone_number', 'address', 'city', 'state', 'zip_code'];

// @desc    Cart + totals + the user's saved shipping details (checkout page)
// @route   GET /api/checkout
// @access  Private (Customer)
exports.getCheckoutSummary = async (req, res) => {
    try {
        const cart = await getCartDetails(req.user._id);
        const user = { name: req.user.name };
        SHIPPING_FIELDS.forEach((f) => { user[f] = req.user[f] || ''; });
        res.json({ success: true, ...cart, user });
    } catch (error) {
        console.error('Checkout Summary Error:', error);
        res.status(500).json({ success: false, message: 'Error fetching cart items' });
    }
};

// @desc    Place a Cash on Delivery order from the cart
// @route   POST /api/checkout/process
// @access  Private (Customer)
exports.processCheckout = async (req, res) => {
    const details = {};
    for (const f of SHIPPING_FIELDS) {
        const value = typeof req.body[f] === 'string' ? req.body[f].trim() : '';
        if (!value || value.length > 300) {
            return res.status(400).json({ success: false, message: `Please enter a valid ${f.replace('_', ' ')}.` });
        }
        details[f] = value;
    }

    // Decrements done so far, undone if a later step fails
    const decremented = [];
    const rollback = () => Promise.all(decremented.map(({ art, qty }) => Art.updateOne({ _id: art }, { $inc: { stock: qty } })));

    try {
        const state = await State.findOne({ state_name: details.state, is_active: true }).lean();
        const city = state && await City.findOne({ state: state._id, city_name: details.city, is_active: true }).lean();
        if (!city) return res.status(400).json({ success: false, message: 'Please select a valid state and city.' });

        // Totals recomputed from DB prices, never from the client
        const { items, finalTotal } = await getCartDetails(req.user._id);
        if (items.length === 0) return res.status(400).json({ success: false, message: 'Cart is empty or error occurred.' });

        // Conditional decrement: fails instead of overselling when stock ran out meanwhile
        for (const item of items) {
            const result = await Art.updateOne({ _id: item.art_id, stock: { $gte: item.quantity } }, { $inc: { stock: -item.quantity } });
            if (!result.modifiedCount) {
                await rollback();
                return res.status(400).json({ success: false, message: `${item.title} is out of stock` });
            }
            decremented.push({ art: item.art_id, qty: item.quantity });
        }

        let order;
        try {
            order = await Order.create({
                user: req.user._id,
                items: items.map((i) => ({ art: i.art_id, title: i.title, quantity: i.quantity, price: i.price })),
                total_amount: finalTotal,
                shipping_address: details.address,
                shipping_city: details.city,
                shipping_state: details.state,
                shipping_zip: details.zip_code,
                phone_number: details.phone_number,
                payment_method: 'COD'
            });
        } catch (error) {
            await rollback();
            throw error;
        }

        // Old flow: save the shipping details as the user's defaults, then clear the cart
        await User.updateOne({ _id: req.user._id }, { $set: details });
        await Cart.deleteMany({ user: req.user._id });
        await notify({ role: 'admin', type: 'order', title: 'New Order', message: `${req.user.name} placed an order of ₹${finalTotal.toFixed(2)}.` });
        await notify.outOfStock(decremented.map((d) => d.art));
        // shortcut: old code emailed an order confirmation (est. delivery +5 days) here; add once a mailer exists

        res.json({ success: true, message: 'Order placed successfully!', orderId: order._id });
    } catch (error) {
        console.error('Process Checkout Error:', error);
        res.status(500).json({ success: false, message: 'Failed to create order' });
    }
};
