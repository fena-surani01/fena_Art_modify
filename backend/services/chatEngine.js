const Order = require('../models/Order');
const CustomRequest = require('../models/CustomRequest');
const Return = require('../models/Return');
const { CANCELLABLE, shortId, findOwnOrder, cancelOrder, requestReturn } = require('./chatOrderActions');

// Ported from Art/user/controller/automationEngine.js (web chat only).
// Ids are "ORD-/REQ-" + last 6 hex chars of the ObjectId instead of MySQL integers.
// Every lookup is scoped to the signed-in user (old code tracked any order id).

const MENU = ['Orders', 'Custom Art'];
const ORD_RE = /ord-?\s*([0-9a-f]{6})\b/;
const REQ_RE = /req-?\s*([0-9a-f]{6})\b/;
const fmt = (d) => new Date(d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const ordId = (text) => (text.match(ORD_RE) || [])[1];

const trackOrder = async (user, short) => {
    const displayOrderId = 'ORD-' + short.toUpperCase();
    const order = await findOwnOrder(user._id, short);
    if (!order) return { text: `No order found matching ID **${displayOrderId}**.`, options: MENU };

    let responseText = `Here is the status for **${displayOrderId}**: \n**Status:** ${order.status}\n**Ordered Date:** ${fmt(order.createdAt)}\n\n`;
    if (order.status === 'Delivered') {
        responseText += `Your order was already delivered. Enjoy your art! 🎉`;
    } else if (order.status === 'Return Requested') {
        const ret = await Return.findOne({ order: order._id }).sort({ estimated_pickup: -1 }).lean();
        responseText += `**Estimated Pickup Date:** ${ret && ret.estimated_pickup ? fmt(ret.estimated_pickup) : 'Soon'} 🚚`;
    } else if (order.status === 'Cancelled') {
        responseText += `This order has been cancelled.`;
    } else {
        if (order.status === 'Shipped') responseText += `Your order has been shipped and is on its way to you! 📦\n\n`;
        const estDelivery = new Date(order.createdAt);
        estDelivery.setDate(estDelivery.getDate() + 5);
        if (estDelivery.toDateString() === new Date().toDateString()) {
            responseText += `Good news! You will receive your order **Today**! 🚚`;
        } else {
            responseText += `**Estimated Delivery Date:** ${fmt(estDelivery)}`;
        }
    }
    return { text: responseText, options: MENU };
};

const trackCustomRequest = async (user, short) => {
    const displayReqId = 'REQ-' + short.toUpperCase();
    const requests = await CustomRequest.find({ user: user._id }).select('payment_status createdAt').lean();
    const req = requests.find(r => String(r._id).endsWith(short));
    if (!req) {
        return { text: `No Custom Art request found matching ID **${displayReqId}**. Please check your Request ID and try again.`, options: MENU };
    }
    let responseText = `Here is the status for **${displayReqId}**: \n**Status:** ${req.payment_status || 'Pending'}\n**Requested Date:** ${fmt(req.createdAt)}\n\n`;
    if (req.payment_status === 'Paid') responseText += `Your request has been paid for and is in progress! 🎨`;
    else if (req.payment_status === 'Cancelled') responseText += `This request has been cancelled.`;
    else responseText += `We are still reviewing your custom art request. We'll be in touch soon!`;
    return { text: responseText, options: MENU };
};

const userOrders = (user) => Order.find({ user: user._id }).sort({ createdAt: -1 }).select('status').lean();

const processMessage = async (messageText, user) => {
    const text = messageText.trim().toLowerCase();

    // Intent: Track Custom Art
    if (['track custom art', 'track custom', 'custom track', 'custom art track'].includes(text)) {
        const requests = await CustomRequest.find({ user: user._id }).sort({ createdAt: -1 }).limit(3).select('_id').lean();
        if (requests.length === 0) return { text: "No Custom Art requests found for your account.", options: MENU };
        return {
            text: "Please select one of your recent Custom Art requests to track:",
            options: requests.map(r => `REQ-${shortId(r._id)}`)
        };
    }

    // Intent: Orders Menu
    if (text === 'orders' || text === 'order') {
        return { text: "Please select an option for your standard orders:", options: ["Track Order", "Cancel Order", "Return Order"] };
    }

    // Intent: Custom Art Menu
    if (text === 'custom art' || text === 'custom') {
        return { text: "Please select an option for your Custom Art requests:", options: ["Track Custom Art"] };
    }

    // Intent: Track Order ("req-" excluded so "track REQ-.." reaches the custom art intent)
    if ((text.includes('track') || text.includes('status') || ORD_RE.test(text) || /^[0-9a-f]{6}$/.test(text))
        && !text.includes('cancel') && !text.includes('return') && !text.includes('promptotherreason')
        && !text.includes('issue ord-') && !REQ_RE.test(text)) {
        const short = ordId(text) || (/^[0-9a-f]{6}$/.test(text) ? text : null);
        if (short) return trackOrder(user, short);

        const orders = await userOrders(user);
        if (orders.length === 0) return { text: "No orders found for your account.", options: MENU };
        const trackable = orders.filter(o => o.status !== 'Cancelled' && o.status !== 'Delivered');
        if (trackable.length === 0) return { text: "You don't have any active orders to track right now.", options: MENU };
        return {
            text: "Please select one of your active orders to track:",
            options: trackable.slice(0, 3).map(o => `ORD-${shortId(o._id)}`)
        };
    }

    // Intent: Track Custom Art Request
    const reqMatch = text.match(REQ_RE);
    if (reqMatch) return trackCustomRequest(user, reqMatch[1]);

    // Intent: Keep Order
    if (text === 'keep order') {
        return { text: "No problem! Your order has not been cancelled.", options: MENU };
    }

    // Intent: Confirm Cancel Order
    if (text.includes('confirm cancel') && ordId(text)) {
        const displayOrderId = 'ORD-' + ordId(text).toUpperCase();
        if (await cancelOrder(user._id, ordId(text))) {
            return { text: `Success! ${displayOrderId} has been successfully cancelled.`, options: MENU };
        }
        return { text: `Sorry, we couldn't cancel ${displayOrderId}. It may have already been shipped or it doesn't belong to you.`, options: MENU };
    }

    // Intent: Return Order (list delivered orders)
    if (text === 'return order' || (text.includes('return') && !text.includes('cancel return') && !text.includes('returnreason')
        && !/return\s*ord-?/.test(text) && !text.includes('issue ord-'))) {
        const orders = await userOrders(user);
        if (orders.length === 0) return { text: "No orders found for your account eligible for return.", options: MENU };
        const returnable = orders.filter(o => o.status === 'Delivered');
        if (returnable.length === 0) return { text: "You don't have any delivered orders eligible for return right now.", options: MENU };
        return {
            text: "Please select a delivered order to return for a Refund:",
            options: returnable.slice(0, 3).map(o => `Return ORD-${shortId(o._id)}`)
        };
    }

    // Intent: Select Return Reason (Prompt)
    const returnPick = text.match(/return\s*ord-?\s*([0-9a-f]{6})\b/);
    if (returnPick) {
        const displayOrderId = 'ORD-' + returnPick[1].toUpperCase();
        return {
            text: `Why would you like to return **${displayOrderId}**?`,
            options: [
                { label: "Different Art?", action: `Confirm ReturnReason ${displayOrderId} Different Art` },
                { label: "Defective product?", action: `Confirm ReturnReason ${displayOrderId} Defective product` },
                { label: "Not Like?", action: `Confirm ReturnReason ${displayOrderId} Not Like` },
                { label: "Other Reason", action: `PromptOtherReason ${displayOrderId}` },
                { label: "Cancel", action: "Cancel Return Process" }
            ]
        };
    }

    // Intent: Confirm Return Reason
    if (text.includes('confirm returnreason') && ordId(text)) {
        const displayOrderId = 'ORD-' + ordId(text).toUpperCase();
        const reasonMatch = text.match(/confirm returnreason\s+ord-?\s*[0-9a-f]{6}\s+(.+)/);
        const displayReasonText = reasonMatch && reasonMatch[1] ? reasonMatch[1].trim() : 'this reason';
        const displayReason = displayReasonText.replace(/\b\w/g, l => l.toUpperCase());
        return {
            text: `Are you sure you want to return **${displayOrderId}** for reason: **${displayReason}**?`,
            options: [
                { label: "Yes", action: `ReturnReason ${displayOrderId} ${displayReason}` },
                { label: "No", action: "Cancel Return Process" }
            ]
        };
    }

    // Intent: Cancel Return Process
    if (text.includes('cancel return process')) {
        return { text: "Your return request has been cancelled.", options: MENU };
    }

    // Intent: Prompt Other Reason
    if (text.includes('promptotherreason') && ordId(text)) {
        const displayOrderId = 'ORD-' + ordId(text).toUpperCase();
        return {
            text: `Please describe your issue below for **${displayOrderId}**:`,
            forceInput: `Issue ${displayOrderId}: `,
            options: [{ label: "Cancel", action: "Cancel Return Process" }]
        };
    }

    // Intent: Confirm Other Reason Input ("Issue ORD-XXXXXX: <typed text>")
    if (text.includes('issue ord-') && ordId(text)) {
        const displayOrderId = 'ORD-' + ordId(text).toUpperCase();
        const parts = messageText.split(':');
        const typedReason = (parts.length > 1 ? parts.slice(1).join(':').trim() : '') || 'Other Issue';
        return {
            text: `Are you sure you want to return **${displayOrderId}** for reason: **${typedReason}**?`,
            options: [
                { label: "Yes", action: `ReturnReason ${displayOrderId} Issue: ${typedReason}` },
                { label: "No", action: "Cancel Return Process" }
            ]
        };
    }

    // Intent: Process Return (Pre-defined or Other)
    if (text.includes('returnreason') && ordId(text)) {
        const short = ordId(text);
        const displayOrderId = 'ORD-' + short.toUpperCase();
        let reason = 'Other';
        let otherReason = '';
        if (text.includes('different art')) reason = 'Different Art';
        else if (text.includes('defective')) reason = 'Defective product';
        else if (text.includes('not like')) reason = 'Not Like';
        else {
            const parts = messageText.split(':');
            otherReason = parts.length > 1 ? parts.slice(1).join(':').trim() : 'No description provided';
        }

        const estPickup = await requestReturn(user._id, short, reason, otherReason);
        if (!estPickup) {
            return { text: `Sorry, we couldn't return ${displayOrderId}. It may not be delivered yet, already have a return request, or it doesn't belong to you.`, options: MENU };
        }
        return {
            text: `Success! Your return for **${displayOrderId}** has been requested for a **Refund**.\n\n🚚 **Estimated Pickup Date:** ${fmt(estPickup)}\n\nOur delivery boy will contact you shortly to pick up the item.`,
            options: MENU
        };
    }

    // Intent: Cancel Order
    if (text.includes('cancel')) {
        const short = ordId(text);
        if (short) {
            const displayOrderId = 'ORD-' + short.toUpperCase();
            return {
                text: `Are you sure you want to cancel **${displayOrderId}**? This action cannot be undone.`,
                options: [
                    { label: "Yes", action: `Confirm Cancel ${displayOrderId}` },
                    { label: "No", action: "Keep Order" }
                ]
            };
        }
        const orders = await userOrders(user);
        if (orders.length === 0) return { text: "No orders found for your account to cancel.", options: MENU };
        const cancelable = orders.filter(o => CANCELLABLE.includes(o.status));
        if (cancelable.length === 0) {
            return { text: "You don't have any orders eligible for cancellation right now (only Pending or Processing orders can be cancelled).", options: MENU };
        }
        return {
            text: "Please select an order to cancel. Note: This action cannot be undone.",
            options: cancelable.slice(0, 3).map(o => `Cancel ORD-${shortId(o._id)}`)
        };
    }

    // Intent: Greeting
    if (['hi', 'hello', 'start', '/start'].includes(text)) {
        return {
            text: "Hello! Welcome to Fenaria. 🎨 Where art finds its true admirers.\n\nI am your automated assistant. How can I help you today?",
            options: MENU
        };
    }

    // Fallback for unknown messages/out-of-scope inputs
    return {
        text: "Sorry, that request seems to be outside my current capabilities! 🎨 Please select a category below or choose an option to get started:",
        options: MENU
    };
};

module.exports = { processMessage };
