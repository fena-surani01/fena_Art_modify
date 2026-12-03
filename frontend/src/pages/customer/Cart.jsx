import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';
import { useDialog } from '../../components/DialogProvider';

// Ported from Art/user/views/cart.ejs + public/js/cart.js

// Bootstrap-styled toast driven by React state (old pages used one #cartToast); also used by Home/ArtDetails/Checkout
export const ShopToast = ({ toast, onClose }) => {
    useEffect(() => {
        if (!toast) return undefined;
        const timer = setTimeout(onClose, 5000);
        return () => clearTimeout(timer);
    }, [toast, onClose]);

    if (!toast) return null;
    return (
        <div className="toast-container position-fixed bottom-0 end-0 p-3" style={{ zIndex: 1055 }}>
            <div className="toast show" role="alert" aria-live="assertive" aria-atomic="true">
                <div className={`toast-header text-white bg-${toast.type}`}>
                    <i className="bi bi-bell-fill me-2"></i>
                    <strong className="me-auto">{toast.type === 'success' ? 'Success' : 'Error'}</strong>
                    <button type="button" className="btn-close btn-close-white" onClick={onClose} aria-label="Close"></button>
                </div>
                <div className="toast-body">{toast.message}</div>
            </div>
        </div>
    );
};

const deliveryDate = () => {
    const date = new Date();
    date.setDate(date.getDate() + 5);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const Cart = () => {
    const dialog = useDialog();
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [toast, setToast] = useState(null);
    const closeToast = useCallback(() => setToast(null), []);

    useEffect(() => {
        axiosClient.get('/cart')
            .then((res) => setItems(res.data.items || []))
            .catch(() => setToast({ message: 'Error fetching cart items', type: 'danger' }))
            .finally(() => setLoading(false));
    }, []);

    // Display-only totals; the server recomputes everything at checkout
    const subTotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const shipping = subTotal > 0 && subTotal <= 1000 ? 100 : 0;
    const finalTotal = subTotal + shipping;
    const hasOutOfStock = items.some((i) => i.stock <= 0);

    const removeFromCart = async (id) => {
        if (!(await dialog.confirm({ title: 'Remove item?', message: 'Are you sure you want to remove this item from your basket?', confirmText: 'Remove', icon: 'bi-cart-x' }))) return;
        try {
            await axiosClient.delete(`/cart/${id}`);
            setItems((list) => list.filter((i) => i._id !== id));
            window.dispatchEvent(new Event('cart:changed'));
        } catch (err) {
            setToast({ message: err.response?.data?.message || 'Failed to remove item', type: 'danger' });
        }
    };

    const updateQty = async (item, newQty) => {
        if (newQty < 1) return;
        if (newQty > item.stock) {
            setToast({ message: 'Maximum stock reached for this item', type: 'danger' });
            return;
        }
        try {
            await axiosClient.put(`/cart/${item._id}/quantity`, { quantity: newQty });
            setItems((list) => list.map((i) => (i._id === item._id ? { ...i, quantity: newQty } : i)));
            window.dispatchEvent(new Event('cart:changed'));
        } catch (err) {
            setToast({ message: err.response?.data?.message || 'Failed to update quantity', type: 'danger' });
        }
    };

    return (
        <section className="container py-5">
            <div className="text-center mb-5">
                <h2 className="section-title">Your <span className="section-highlight">Basket</span></h2>
            </div>

            <div className="row">
                <div className="col-lg-8">
                    {loading ? (
                        <div className="text-center py-5"><div className="spinner-border text-dark" role="status"><span className="visually-hidden">Loading...</span></div></div>
                    ) : items.length === 0 ? (
                        <div className="text-center py-5">
                            <i className="bi bi-cart-x text-muted" style={{ fontSize: '4rem' }}></i>
                            <h4 className="mt-3">Your basket is empty!</h4>
                            <Link to="/" className="btn art-btn mt-3">Continue Shopping</Link>
                        </div>
                    ) : items.map((item) => {
                        const out = item.stock <= 0;
                        return (
                            <div key={item._id} className={`card mb-3 shadow-sm border-0 ${out ? 'opacity-75 bg-light' : ''}`} style={out ? { filter: 'grayscale(0.5)' } : undefined}>
                                <div className="row g-0">
                                    <div className="col-md-4" style={{ height: '200px' }}>
                                        <Link to={`/art/${item.art_id}`}>
                                            {item.image && <img src={item.image} className="img-fluid rounded-start w-100 h-100" style={{ objectFit: 'cover' }} alt={item.title} />}
                                        </Link>
                                    </div>
                                    <div className="col-md-8">
                                        <div className="card-body">
                                            <div className="d-flex justify-content-between align-items-start">
                                                <h5 className="card-title art-title fs-3 mb-0">
                                                    <Link to={`/art/${item.art_id}`} className="text-decoration-none text-dark">{item.title}</Link>
                                                </h5>
                                                <button className="btn text-danger p-0" onClick={() => removeFromCart(item._id)} title="Remove item" aria-label="Remove item">
                                                    <i className="bi bi-trash fs-4"></i>
                                                </button>
                                            </div>
                                            <p className="card-text text-muted mb-1"><small>By {item.artist_name}</small></p>
                                            <p className="card-text mb-1">
                                                <span className="badge bg-secondary">{item.category}</span>
                                                {item.art_type && <span className="badge bg-info text-dark ms-1">{item.art_type}</span>}
                                                {item.art_size && <span className="badge bg-light text-dark border ms-1">{item.art_size}</span>}
                                            </p>

                                            {out ? (
                                                <div className="mt-3">
                                                    <span className="badge bg-danger p-2 fs-6 rounded-pill"><i className="bi bi-exclamation-circle me-1"></i> Out of Stock</span>
                                                    <p className="text-danger small mt-1 mb-0">Please remove this item to proceed.</p>
                                                </div>
                                            ) : (
                                                <div className="d-flex justify-content-between align-items-center mt-3">
                                                    <div className="input-group" style={{ width: '120px' }}>
                                                        <button className="btn btn-outline-secondary btn-sm" type="button" onClick={() => updateQty(item, item.quantity - 1)} disabled={item.quantity <= 1} aria-label="Decrease quantity">-</button>
                                                        <input type="text" className="form-control text-center form-control-sm" value={item.quantity} readOnly aria-label="Quantity" />
                                                        <button className="btn btn-outline-secondary btn-sm" type="button" onClick={() => updateQty(item, item.quantity + 1)} aria-label="Increase quantity">+</button>
                                                    </div>
                                                    <p className="card-text fw-bold fs-4 art-price mb-0">₹{(item.price * item.quantity).toFixed(2)}</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>

                <div className="col-lg-4">
                    <div className="card shadow-sm border-0" style={{ backgroundColor: '#f8f9fa' }}>
                        <div className="card-body p-4">
                            <h5 className="card-title mb-4 fs-4 border-bottom pb-2">Order Summary</h5>
                            <div className="d-flex justify-content-between mb-3 fs-5">
                                <span className="text-muted">Subtotal</span>
                                <span className="fw-semibold">₹{subTotal.toFixed(2)}</span>
                            </div>
                            <div className="d-flex justify-content-between mb-1 fs-5">
                                <span className="text-muted">Shipping</span>
                                <span className="fw-semibold">{shipping > 0 ? `₹${shipping.toFixed(2)}` : <span className="text-success">Free</span>}</span>
                            </div>
                            <div className="text-muted mb-3" style={{ fontSize: '0.8rem' }}>
                                <i className="bi bi-info-circle"></i> Free shipping on orders over ₹1000
                            </div>
                            <hr />
                            <div className="d-flex justify-content-between mb-4">
                                <span className="fw-bold fs-4">Total</span>
                                <span className="fw-bold fs-3 text-primary">₹{finalTotal.toFixed(2)}</span>
                            </div>
                            <Link to="/checkout" className={`btn art-btn w-100 fs-5 py-2 ${items.length === 0 || hasOutOfStock ? 'disabled' : ''}`}>
                                {hasOutOfStock ? 'Remove out of stock items' : 'Proceed to Checkout'}
                            </Link>

                            {items.length > 0 && (
                                <div className="mt-4 pt-4 border-top">
                                    <h6 className="mb-4">Estimated Delivery</h6>
                                    <div className="position-relative mx-3">
                                        <div className="progress" style={{ height: '3px' }}>
                                            <div className="progress-bar bg-success" role="progressbar" style={{ width: '50%' }} aria-valuenow="50" aria-valuemin="0" aria-valuemax="100"></div>
                                        </div>
                                        <span className="position-absolute top-0 start-0 translate-middle btn btn-sm btn-success rounded-pill d-flex align-items-center justify-content-center delivery-step"><i className="bi bi-box-seam"></i></span>
                                        <span className="position-absolute top-0 start-50 translate-middle btn btn-sm btn-success rounded-pill d-flex align-items-center justify-content-center delivery-step"><i className="bi bi-truck"></i></span>
                                        <span className="position-absolute top-0 start-100 translate-middle btn btn-sm btn-secondary rounded-pill d-flex align-items-center justify-content-center delivery-step"><i className="bi bi-house-door"></i></span>
                                    </div>
                                    <div className="d-flex justify-content-between text-muted mt-3" style={{ fontSize: '0.85rem' }}>
                                        <div className="text-center" style={{ marginLeft: '-10px' }}>Packed</div>
                                        <div className="text-center">Shipped</div>
                                        <div className="text-center fw-bold text-dark" style={{ marginRight: '-10px' }}>{deliveryDate()}</div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <ShopToast toast={toast} onClose={closeToast} />
        </section>
    );
};

export default Cart;
