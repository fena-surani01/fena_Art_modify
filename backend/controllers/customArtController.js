const CustomRequest = require('../models/CustomRequest');
const { uploadImage, deleteImage } = require('../utils/imagekit');
const notify = require('../utils/notify');

// Same table the old customArt page and controller used
const PRICE_TABLE = {
    formats: { 'Black & White': 1000, Color: 2000 },
    sizes: { A4: 1, A3: 1.5, A2: 2 },
    maxQty: 10,
    shippingFee: 100,         // charged when 0 < subtotal <= freeShippingAbove
    freeShippingAbove: 1000
};

const calcPrice = (size, format, qty) => {
    const subTotal = PRICE_TABLE.formats[format] * PRICE_TABLE.sizes[size] * qty;
    const shipping = subTotal > 0 && subTotal <= PRICE_TABLE.freeShippingAbove ? PRICE_TABLE.shippingFee : 0;
    return { subTotal, shipping, total: subTotal + shipping };
};

// @route GET /api/custom-art/price-table
exports.getPriceTable = (req, res) => res.json({ success: true, priceTable: PRICE_TABLE });

// @route POST /api/custom-art
exports.submitCustomRequest = async (req, res) => {
    const str = (v, max = 500) => String(v ?? '').trim().slice(0, max);
    const b = req.body || {};
    const size = str(b.size);
    const format = str(b.format);
    const qty = Number(b.qty);
    const description = str(b.description, 2000);
    const shipping = {
        shipping_address: str(b.shipping_address),
        shipping_city: str(b.shipping_city, 100),
        shipping_state: str(b.shipping_state, 100),
        shipping_zip: str(b.shipping_zip, 20),
        phone_number: str(b.phone_number, 20)
    };

    const bad = (message) => res.status(400).json({ success: false, message });
    if (!b.reference_image) return bad('Please upload a reference image.');
    if (!(size in PRICE_TABLE.sizes)) return bad('Please select an artwork size.');
    if (!Number.isInteger(qty) || qty < 1 || qty > PRICE_TABLE.maxQty) return bad('Please enter a valid number of subjects.');
    if (!(format in PRICE_TABLE.formats)) return bad('Please select an artwork style.');
    if (!description) return bad('Please provide special instructions.');
    if (Object.values(shipping).some((v) => !v)) return bad('Please fill in all shipping details.');
    if (!/^[0-9+\-\s()]{7,20}$/.test(shipping.phone_number)) return bad('Please enter a valid phone number.');
    // Only COD exists; online payment was "Coming soon!" on the old page
    if (b.payment_method && b.payment_method !== 'COD') return bad('Only Cash on Delivery is available.');

    let image;
    try {
        image = await uploadImage(b.reference_image, `custom-${req.user._id}-${Date.now()}`);
    } catch (error) {
        if (error.status === 400) return bad(error.message);
        console.error('Custom Art Upload Error:', error);
        return res.status(500).json({ success: false, message: 'Failed to upload image' });
    }

    try {
        const request = await CustomRequest.create({
            user: req.user._id,
            reference_image: image.url,
            imagekit_file_id: image.fileId,
            description, size, format, qty,
            estimated_price: calcPrice(size, format, qty).total, // client price is ignored
            ...shipping,
            payment_method: 'COD',
            payment_status: 'Pending'
        });
        await notify({ role: 'admin', type: 'custom', title: 'New Custom Art Request', message: `${req.user.name} requested a ${size} ${format} artwork.` });
        // shortcut: old code emailed the customer a confirmation here; no email in the new app yet
        res.status(201).json({ success: true, message: 'Request submitted successfully', request_id: request._id });
    } catch (error) {
        await deleteImage(image.fileId);
        console.error('Custom Art Submit Error:', error);
        res.status(500).json({ success: false, message: 'Failed to submit request' });
    }
};

exports.calcPrice = calcPrice;
