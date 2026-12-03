import React from 'react';
import { Link } from 'react-router-dom';

// Ported from Art/user/views/checkout-success.ejs
const CheckoutSuccess = () => (
    <section className="container py-5 text-center d-flex flex-column justify-content-center align-items-center" style={{ minHeight: '60vh' }}>
        <div className="mb-4">
            <i className="bi bi-check-circle-fill text-success" style={{ fontSize: '5rem' }}></i>
        </div>
        <h1 className="hero-title" style={{ fontFamily: "'Caveat', cursive", fontSize: '4rem', color: '#2C3E50' }}>Thank You!</h1>
        <h4 className="text-muted mb-4">Your order has been placed successfully.</h4>
        <p className="text-secondary mb-5" style={{ maxWidth: '500px' }}>
            We have received your order and will begin processing it shortly. You can track its status from your dashboard.
        </p>
        <div className="d-flex gap-3 justify-content-center">
            <Link to="/" className="btn btn-outline-dark px-4 py-2">Return Home</Link>
        </div>
    </section>
);

export default CheckoutSuccess;
