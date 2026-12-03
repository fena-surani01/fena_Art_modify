import React, { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axiosClient from '../api/axiosClient';

// Ported from Art/user/views/partials/navbar.ejs
const Navbar = () => {
    const { user, logout } = useAuth();
    const [cartCount, setCartCount] = useState(0);

    // Badge refreshes whenever a page dispatches window 'cart:changed'
    useEffect(() => {
        if (!user) return undefined; // guests have no cart
        const refresh = () => axiosClient.get('/cart/count')
            .then((res) => setCartCount(res.data.count || 0))
            .catch((err) => console.error('Error fetching cart count', err));
        refresh();
        window.addEventListener('cart:changed', refresh);
        return () => window.removeEventListener('cart:changed', refresh);
    }, [user]);

    return (
        <nav className="navbar navbar-expand-lg navbar-dark bg-dark shadow sticky-top">
            <div className="container">
                <Link className="navbar-brand d-flex align-items-center" to="/">
                    <span className="ms-2 brand-name">Fenaria ☘︎˖</span>
                </Link>

                <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNav">
                    <span className="navbar-toggler-icon"></span>
                </button>

                <div className="collapse navbar-collapse" id="navbarNav">
                    <ul className="navbar-nav mx-auto">
                        <li className="nav-item"><NavLink className="nav-link" to="/" end>Home</NavLink></li>
                        <li className="nav-item"><NavLink className="nav-link" to="/artists">Artists</NavLink></li>
                        <li className="nav-item"><NavLink className="nav-link" to="/custom-art">Custom Art</NavLink></li>
                        <li className="nav-item"><NavLink className="nav-link" to="/orders">Orders</NavLink></li>
                        <li className="nav-item">
                            <NavLink className="nav-link nav-happy-customer" to="/happy-customers">
                                <i className="bi bi-stars"></i> Happy Customers
                            </NavLink>
                        </li>
                    </ul>

                    <div className="d-flex">
                        {!user ? (
                            <div className="nav-icons">
                                <Link to="/cart" className="text-white" aria-label="Cart">
                                    <i className="bi bi-cart"></i>
                                </Link>
                                <Link to="/login" className="nav-signin" aria-label="Sign in">
                                    <i className="bi bi-person-circle"></i>
                                    <span>Sign in</span>
                                </Link>
                            </div>
                        ) : (
                        <div className="nav-icons">
                            <div className="dropdown d-inline-block">
                                <a href="#" className="text-white text-decoration-none" data-bs-toggle="dropdown" aria-expanded="false" aria-label="Profile">
                                    <i className="bi bi-person-circle"></i>
                                </a>
                                <ul className="dropdown-menu dropdown-menu-end shadow-lg border-0 mt-3" style={{ minWidth: '200px', borderRadius: '12px' }}>
                                    <li><h6 className="dropdown-header fw-bold text-dark fs-6">{user?.name || 'My Profile'}</h6></li>
                                    <li><hr className="dropdown-divider" /></li>
                                    <li>
                                        <Link className="dropdown-item py-2 fw-semibold text-secondary" to="/orders">
                                            <i className="bi bi-box-seam me-2 text-primary"></i> My Orders
                                        </Link>
                                    </li>
                                </ul>
                            </div>

                            <Link to="/cart" className="position-relative text-white" aria-label="Cart">
                                <i className="bi bi-cart"></i>
                                {cartCount > 0 && (
                                    <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger shadow" style={{ fontSize: '0.65rem' }}>
                                        {cartCount}
                                    </span>
                                )}
                            </Link>

                            <button type="button" className="text-white" onClick={logout} aria-label="Sign out">
                                <i className="bi bi-box-arrow-right"></i>
                            </button>
                        </div>
                        )}
                    </div>
                </div>
            </div>
        </nav>
    );
};

export default Navbar;
