const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Art = require('../models/Art');
const ArtImage = require('../models/ArtImage');

// Old rule: flat ₹100 shipping on orders up to ₹1000, free above
const shippingFor = (subTotal) => (subTotal > 0 && subTotal <= 1000 ? 100 : 0);

// Cart rows joined with their art (DB prices) + first image, and the totals. Shared with checkout.
const getCartDetails = async (userId) => {
    const rows = await Cart.find({ user: userId }).sort({ createdAt: -1 }).populate('art').lean();
    // Drop rows whose art was deleted by the admin
    const orphanIds = rows.filter((r) => !r.art).map((r) => r._id);
    if (orphanIds.length) await Cart.deleteMany({ _id: { $in: orphanIds } });
    const valid = rows.filter((r) => r.art);

    const images = await ArtImage.find({ category: 'Art', art: { $in: valid.map((r) => r.art._id) } })
        .sort({ createdAt: 1 }).lean();
    const firstImage = {};
    images.forEach((img) => { firstImage[String(img.art)] ??= img.url; });

    const items = valid.map((r) => ({
        _id: r._id,
        quantity: r.quantity,
        art_id: r.art._id,
        title: r.art.title,
        price: r.art.price,
        category: r.art.category,
        artist_name: r.art.artist_name,
        art_type: r.art.art_type,
        art_size: r.art.art_size,
        stock: r.art.stock,
        image: firstImage[String(r.art._id)] || ''
    }));
    const subTotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const shipping = shippingFor(subTotal);
    return { items, subTotal, shipping, finalTotal: subTotal + shipping };
};

// @desc    Add an art to the cart (or +1 if already there)
// @route   POST /api/cart
// @access  Private (Customer)
exports.addToCart = async (req, res) => {
    try {
        const { artId } = req.body;
        if (!mongoose.isValidObjectId(artId)) return res.status(400).json({ success: false, message: 'Invalid art id' });

        const art = await Art.findById(artId).lean();
        if (!art) return res.status(404).json({ success: false, message: 'Artwork not found' });
        if (art.stock <= 0) return res.status(400).json({ success: false, message: `${art.title} is out of stock` });

        const existing = await Cart.findOne({ user: req.user._id, art: artId }).lean();
        if (existing && existing.quantity >= art.stock) {
            return res.status(400).json({ success: false, message: 'Maximum stock reached for this item' });
        }

        await Cart.updateOne({ user: req.user._id, art: artId }, { $inc: { quantity: 1 } }, { upsert: true });
        res.json({ success: true, message: 'Item added to basket successfully!' });
    } catch (error) {
        console.error('Add To Cart Error:', error);
        res.status(500).json({ success: false, message: 'Failed to add item to cart' });
    }
};

// @desc    Cart items + totals
// @route   GET /api/cart
// @access  Private (Customer)
exports.getCart = async (req, res) => {
    try {
        res.json({ success: true, ...(await getCartDetails(req.user._id)) });
    } catch (error) {
        console.error('Get Cart Error:', error);
        res.status(500).json({ success: false, message: 'Error fetching cart items' });
    }
};

// @desc    Remove one cart row
// @route   DELETE /api/cart/:id
// @access  Private (Customer)
exports.removeCartItem = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid cart item id' });
        const result = await Cart.deleteOne({ _id: req.params.id, user: req.user._id });
        if (!result.deletedCount) return res.status(404).json({ success: false, message: 'Cart item not found' });
        res.json({ success: true, message: 'Item removed successfully' });
    } catch (error) {
        console.error('Remove Cart Item Error:', error);
        res.status(500).json({ success: false, message: 'Failed to remove item' });
    }
};

// @desc    Set the quantity of a cart row (1..stock)
// @route   PUT /api/cart/:id/quantity
// @access  Private (Customer)
exports.updateQuantity = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid cart item id' });
        const quantity = Number(req.body.quantity);
        if (!Number.isInteger(quantity) || quantity < 1) return res.status(400).json({ success: false, message: 'Invalid quantity' });

        const row = await Cart.findOne({ _id: req.params.id, user: req.user._id }).populate('art', 'stock');
        if (!row || !row.art) return res.status(404).json({ success: false, message: 'Cart item not found' });
        if (quantity > row.art.stock) return res.status(400).json({ success: false, message: 'Maximum stock reached for this item' });

        row.quantity = quantity;
        await row.save();
        res.json({ success: true, message: 'Quantity updated' });
    } catch (error) {
        console.error('Update Cart Quantity Error:', error);
        res.status(500).json({ success: false, message: 'Failed to update quantity' });
    }
};

// @desc    Total quantity in the cart (navbar badge)
// @route   GET /api/cart/count
// @access  Private (Customer)
exports.getCartCount = async (req, res) => {
    try {
        const [agg] = await Cart.aggregate([
            { $match: { user: req.user._id } },
            { $group: { _id: null, count: { $sum: '$quantity' } } }
        ]);
        res.json({ success: true, count: agg ? agg.count : 0 });
    } catch (error) {
        console.error('Get Cart Count Error:', error);
        res.status(500).json({ success: false, count: 0 });
    }
};

// @desc    Art ids already in the cart ("Go to Bag" buttons)
// @route   GET /api/cart/items
// @access  Private (Customer)
exports.getCartItemIds = async (req, res) => {
    try {
        const ids = await Cart.distinct('art', { user: req.user._id });
        res.json({ success: true, artIds: ids.map(String) });
    } catch (error) {
        console.error('Get Cart Item Ids Error:', error);
        res.status(500).json({ success: false, artIds: [] });
    }
};

exports.getCartDetails = getCartDetails;
