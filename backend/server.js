const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');

// Load environment variables
dotenv.config();

// Connect to MongoDB
connectDB();

const app = express();

// Middlewares
app.use(cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true
}));
// Images are uploaded as base64 data URLs in JSON (see utils/imagekit.js), hence the bigger limit
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true }));

// Health Check Endpoint (Essential for Render Free Tier Keep-Alive)
app.get('/api/health', (req, res) => {
    res.status(200).json({
        status: 'online',
        service: 'Fenaria Art Studio Backend',
        timestamp: new Date().toISOString()
    });
});

// Mount Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/arts', require('./routes/artRoutes'));

// Customer portal
app.use('/api/custom-art', require('./routes/customArtRoutes'));
app.use('/api/artists', require('./routes/artistPublicRoutes'));
app.use('/api/happy-customers', require('./routes/galleryRoutes'));
app.use('/api/chat', require('./routes/chatRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/reviews', require('./routes/reviewRoutes'));
app.use('/api/cart', require('./routes/cartRoutes'));
app.use('/api/checkout', require('./routes/checkoutRoutes'));
app.use('/api/locations', require('./routes/locationPublicRoutes'));

// Admin portal
app.use('/api/admin/artists', require('./routes/artistRoutes'));
app.use('/api/admin/profile', require('./routes/profileRoutes'));
app.use('/api/admin/orders', require('./routes/orderAdminRoutes'));
app.use('/api/admin/returns', require('./routes/returnRoutes'));
app.use('/api/admin/reviews', require('./routes/reviewAdminRoutes'));
app.use('/api/admin/attendance', require('./routes/attendanceRoutes'));
app.use('/api/admin/custom-requests', require('./routes/customRequestAdminRoutes'));
app.use('/api/admin/notifications', require('./routes/notificationRoutes'));
app.use('/api/admin/arts', require('./routes/artAdminRoutes'));
app.use('/api/admin/art-images', require('./routes/artImageRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));

// 404 Route Handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: `Endpoint ${req.method} ${req.originalUrl} not found.`
    });
});

// Global Error Handler
app.use((err, req, res, next) => {
    console.error('Unhandled Server Error:', err);
    res.status(err.status || 500).json({
        success: false,
        message: err.message || 'Internal Server Error'
    });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Fenaria Backend running on port ${PORT} (Environment: ${process.env.NODE_ENV || 'development'})`);
});
