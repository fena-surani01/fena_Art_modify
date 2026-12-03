import React from 'react';
import { Link } from 'react-router-dom';

// Ported from Art/user/views/partials/footer.ejs (support chat + review modal come with their own features)
const Footer = () => (
    <footer className="footer-section">
        <div className="container">
            <div className="footer-brand">Fenaria</div>

            <div className="footer-links">
                <Link to="/">Home</Link>
                <Link to="/artists">Artist</Link>
                <Link to="/custom-art">Custom Art</Link>
                <Link to="/orders">Order</Link>
                <Link to="/happy-customers">Happy Customer</Link>
            </div>

            <div className="footer-social">
                <a href="https://www.instagram.com/fena_the_artist01/" target="_blank" rel="noreferrer" aria-label="Instagram">
                    <i className="bi bi-instagram"></i>
                </a>
            </div>

            <div className="footer-bottom">© 2026 Fenaria. All rights reserved.</div>
        </div>
    </footer>
);

export default Footer;
