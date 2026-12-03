const Notification = require('../models/Notification');
const Art = require('../models/Art');

// notify({ role: 'admin', type: 'order', title, message })  or  notify({ role: 'artist', user: artistId, ... })
// type: order | cancel | stock | return | custom | review | info (colour in the admin bell)
// Never throws: a failed notification must not fail the action that triggered it.
const notify = async ({ role, user, type = 'info', title, message = '' }) => {
    try {
        await Notification.create({ role, user, type, title, message });
    } catch (error) {
        console.error('Notification error:', error.message);
    }
};

// Tell the admin about any of these arts that just hit 0 stock
notify.outOfStock = async (artIds) => {
    try {
        const arts = await Art.find({ _id: { $in: artIds }, stock: { $lte: 0 } }).select('title').lean();
        await Promise.all(arts.map((a) => notify({ role: 'admin', type: 'stock', title: 'Out of Stock', message: `"${a.title}" is now out of stock.` })));
    } catch (error) {
        console.error('Out of stock notification error:', error.message);
    }
};

module.exports = notify;
