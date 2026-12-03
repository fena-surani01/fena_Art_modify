const Order = require('../models/Order');
const Art = require('../models/Art');
const Return = require('../models/Return');
const notify = require('../utils/notify');

// Same rules as the customer orders page
const CANCELLABLE = ['Pending', 'Processing'];

// Display id like old #ORD-12: last 6 hex chars of the ObjectId (admin pages use the same)
const shortId = (id) => String(id).slice(-6).toUpperCase();

// Resolve "ORD-ABC123" to one of the user's own orders (never another user's).
// shortcut: scans the user's own orders in JS; add an indexed order number if users get thousands of orders.
const findOwnOrder = async (userId, short) => {
    const orders = await Order.find({ user: userId }).select('_id').lean();
    const hit = orders.find(o => String(o._id).endsWith(short.toLowerCase()));
    return hit ? Order.findById(hit._id) : null;
};

// Returns true when cancelled. Conditional update makes stock restore happen once only.
const cancelOrder = async (userId, short) => {
    const found = await findOwnOrder(userId, short);
    if (!found) return false;
    const order = await Order.findOneAndUpdate(
        { _id: found._id, user: userId, status: { $in: CANCELLABLE } },
        { status: 'Cancelled' },
        { new: true }
    );
    if (!order) return false;
    for (const item of order.items) {
        await Art.updateOne({ _id: item.art }, { $inc: { stock: item.quantity } });
    }
    await notify({ role: 'admin', type: 'cancel', title: 'Order Cancelled', message: `Order #ORD-${shortId(order._id)} was cancelled via chat.` });
    return true;
};

// Returns the estimated pickup date, or null when the order is not eligible.
const requestReturn = async (userId, short, reason, otherReason) => {
    const found = await findOwnOrder(userId, short);
    if (!found || found.status !== 'Delivered') return null;
    if (await Return.exists({ order: found._id })) return null;

    const order = await Order.findOneAndUpdate(
        { _id: found._id, user: userId, status: 'Delivered' },
        { status: 'Return Requested' },
        { new: true }
    );
    if (!order) return null;

    const estimated_pickup = new Date();
    estimated_pickup.setDate(estimated_pickup.getDate() + 3);
    try {
        await Return.create({ order: order._id, user: userId, reason, other_reason: otherReason, estimated_pickup });
    } catch (error) {
        // Keep order and returns consistent if the insert fails
        await Order.updateOne({ _id: order._id }, { status: 'Delivered' });
        throw error;
    }
    await notify({ role: 'admin', type: 'return', title: 'Return Requested', message: `Return requested via chat for order #ORD-${shortId(order._id)} (${reason}).` });
    return estimated_pickup;
};

module.exports = { CANCELLABLE, shortId, findOwnOrder, cancelOrder, requestReturn };
