import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';
import { ShopToast } from './Cart';

// Ported from Art/user/views/checkout.ejs (3-step COD checkout)
const STEPS = ['Shipping Details', 'Review Order', 'Payment'];

const Checkout = () => {
    const navigate = useNavigate();
    const [step, setStep] = useState(1);
    const [cart, setCart] = useState(null);
    const [form, setForm] = useState({ name: '', phone_number: '', address: '', state: '', city: '', zip_code: '' });
    const [states, setStates] = useState([]);
    const [placing, setPlacing] = useState(false);
    const [toast, setToast] = useState(null);
    const closeToast = useCallback(() => setToast(null), []);
    const showError = (message) => setToast({ message, type: 'danger' });

    useEffect(() => {
        Promise.all([axiosClient.get('/checkout'), axiosClient.get('/locations')])
            .then(([checkoutRes, locRes]) => {
                const data = checkoutRes.data;
                // Don't allow checkout with an empty cart
                if (data.items.length === 0) return navigate('/cart', { replace: true });
                setCart(data);
                setStates(locRes.data.states || []);
                const u = data.user;
                setForm({ name: u.name || '', phone_number: u.phone_number, address: u.address, state: u.state, city: u.city, zip_code: u.zip_code });
            })
            .catch(() => showError('Error fetching cart items'));
    }, [navigate]);

    const selectedState = states.find((s) => s.state_name === form.state);
    const stateId = selectedState?._id;
    const stateCities = selectedState?.cities || [];

    const onChange = (e) => {
        const { name, value } = e.target;
        // Changing the state resets the city, like the old dropdown
        setForm((f) => (name === 'state' ? { ...f, state: value, city: '' } : { ...f, [name]: value }));
    };

    const nextStep = (target) => {
        if (target === 2) {
            if (!form.name.trim()) return showError('Please enter your Full Name.');
            if (!form.phone_number.trim()) return showError('Please enter your Phone Number.');
            if (!form.address.trim()) return showError('Please enter your Address.');
            if (!stateCities.some((c) => c.city_name === form.city)) return showError('Please enter your City.');
            if (!stateId) return showError('Please enter your State.');
            if (!form.zip_code.trim()) return showError('Please enter your ZIP Code.');
        }
        setStep(target);
    };

    const placeOrder = async (e) => {
        e.preventDefault();
        setPlacing(true);
        try {
            await axiosClient.post('/checkout/process', { ...form, payment_method: 'COD' });
            window.dispatchEvent(new Event('cart:changed'));
            navigate('/checkout/success', { replace: true });
        } catch (err) {
            showError(err.response?.data?.message || 'Something went wrong!');
            setPlacing(false);
        }
    };

    if (!cart) {
        return (
            <div className="container text-center py-5">
                <div className="spinner-border text-dark" role="status"><span className="visually-hidden">Loading...</span></div>
                <ShopToast toast={toast} onClose={closeToast} />
            </div>
        );
    }

    return (
        <div className="checkout-page">
            <section className="container py-5">
                <div className="text-center mb-5">
                    <h2 className="section-title">Secure <span className="section-highlight">Checkout</span></h2>
                </div>

                <div className="row justify-content-center">
                    <div className="col-lg-8">
                        <div className="step-indicator">
                            {STEPS.map((label, i) => (
                                <div key={label} className={`step ${step === i + 1 ? 'active' : ''} ${step > i + 1 ? 'completed' : ''}`}>
                                    <div className="step-circle">{i + 1}</div>
                                    <div className="fw-semibold">{label}</div>
                                </div>
                            ))}
                        </div>

                        <div className="card shadow-sm border-0" style={{ borderRadius: '15px' }}>
                            <div className="card-body p-4 p-md-5">
                                <form onSubmit={placeOrder} noValidate>
                                    {step === 1 && (
                                        <div className="checkout-section">
                                            <h4 className="mb-4 fw-bold">Shipping Information</h4>
                                            <div className="row g-3">
                                                <div className="col-md-6">
                                                    <label className="form-label text-muted small fw-bold" htmlFor="name">Full Name (Required)</label>
                                                    <input type="text" className="form-control" name="name" id="name" value={form.name} onChange={onChange} required style={{ background: '#f8f9fa' }} />
                                                </div>
                                                <div className="col-md-6">
                                                    <label className="form-label text-muted small fw-bold" htmlFor="phone_number">Phone Number (Required)</label>
                                                    <input type="text" className="form-control" name="phone_number" id="phone_number" value={form.phone_number} onChange={onChange} required placeholder="Enter your phone number" />
                                                </div>
                                                <div className="col-12">
                                                    <label className="form-label text-muted small fw-bold" htmlFor="address">Address (Required)</label>
                                                    <input type="text" className="form-control" name="address" id="address" value={form.address} onChange={onChange} required placeholder="123 Art Street, Apt 4B" />
                                                </div>
                                                <div className="col-md-4">
                                                    <label className="form-label text-muted small fw-bold" htmlFor="state">State (Required)</label>
                                                    <select className="form-select" name="state" id="state" value={stateId ? form.state : ''} onChange={onChange} required>
                                                        <option value="" disabled>Select a State...</option>
                                                        {states.map((s) => <option key={s._id} value={s.state_name}>{s.state_name}</option>)}
                                                    </select>
                                                </div>
                                                <div className="col-md-5">
                                                    <label className="form-label text-muted small fw-bold" htmlFor="city">City (Required)</label>
                                                    <select className="form-select" name="city" id="city" value={stateCities.some((c) => c.city_name === form.city) ? form.city : ''} onChange={onChange} required disabled={!stateId}>
                                                        <option value="" disabled>Select a City...</option>
                                                        {stateCities.map((c) => <option key={c._id} value={c.city_name}>{c.city_name}</option>)}
                                                    </select>
                                                </div>
                                                <div className="col-md-3">
                                                    <label className="form-label text-muted small fw-bold" htmlFor="zip_code">ZIP Code (Required)</label>
                                                    <input type="text" className="form-control" name="zip_code" id="zip_code" value={form.zip_code} onChange={onChange} required placeholder="400001" />
                                                </div>
                                            </div>
                                            <div className="text-end mt-4">
                                                <button type="button" className="btn art-btn px-4" onClick={() => nextStep(2)}>Continue to Review <i className="bi bi-arrow-right ms-2"></i></button>
                                            </div>
                                        </div>
                                    )}

                                    {step === 2 && (
                                        <div className="checkout-section">
                                            <h4 className="mb-4 fw-bold">Review Your Order</h4>
                                            <div className="table-responsive mb-4">
                                                <table className="table align-middle">
                                                    <thead className="table-light">
                                                        <tr>
                                                            <th>Artwork</th>
                                                            <th className="text-center">Qty</th>
                                                            <th className="text-end">Price</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {cart.items.map((item) => (
                                                            <tr key={item._id}>
                                                                <td>
                                                                    <div className="d-flex align-items-center">
                                                                        {item.image && <img src={item.image} alt={item.title} className="me-3 checkout-thumb" />}
                                                                        <div>
                                                                            <h6 className="mb-0 fw-bold">{item.title}</h6>
                                                                            <small className="text-muted">{item.artist_name}</small>
                                                                        </div>
                                                                    </div>
                                                                </td>
                                                                <td className="text-center">{item.quantity}</td>
                                                                <td className="text-end fw-semibold">₹{(item.price * item.quantity).toFixed(2)}</td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>

                                            <div className="row justify-content-end">
                                                <div className="col-md-6 col-lg-5">
                                                    <div className="d-flex justify-content-between mb-2">
                                                        <span className="text-muted">Subtotal:</span>
                                                        <span className="fw-semibold">₹{cart.subTotal.toFixed(2)}</span>
                                                    </div>
                                                    <div className="d-flex justify-content-between mb-2 border-bottom pb-2">
                                                        <span className="text-muted">Shipping:</span>
                                                        <span className="fw-semibold">{cart.shipping > 0 ? `₹${cart.shipping.toFixed(2)}` : 'Free'}</span>
                                                    </div>
                                                    <div className="d-flex justify-content-between mb-3">
                                                        <span className="fw-bold fs-5">Total:</span>
                                                        <span className="fw-bold fs-4 text-primary">₹{cart.finalTotal.toFixed(2)}</span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="d-flex justify-content-between mt-4">
                                                <button type="button" className="btn btn-light px-4" onClick={() => nextStep(1)}><i className="bi bi-arrow-left me-2"></i> Back</button>
                                                <button type="button" className="btn art-btn px-4" onClick={() => nextStep(3)}>Continue to Payment <i className="bi bi-arrow-right ms-2"></i></button>
                                            </div>
                                        </div>
                                    )}

                                    {step === 3 && (
                                        <div className="checkout-section">
                                            <h4 className="mb-4 fw-bold">Select Payment Method</h4>

                                            <div className="card mb-3 border border-2 border-primary" style={{ backgroundColor: '#f8fbff', cursor: 'pointer' }}>
                                                <div className="card-body">
                                                    <div className="form-check d-flex align-items-center">
                                                        <input className="form-check-input me-3" type="radio" name="payment_method" id="payCOD" value="COD" defaultChecked style={{ transform: 'scale(1.5)' }} />
                                                        <label className="form-check-label w-100" htmlFor="payCOD">
                                                            <div className="d-flex justify-content-between align-items-center">
                                                                <div>
                                                                    <h6 className="mb-0 fw-bold">Cash on Delivery (COD)</h6>
                                                                    <small className="text-muted">Pay with cash when your artwork arrives.</small>
                                                                </div>
                                                                <i className="bi bi-cash-coin fs-2 text-primary"></i>
                                                            </div>
                                                        </label>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="card mb-4" style={{ cursor: 'not-allowed', opacity: 0.6 }}>
                                                <div className="card-body">
                                                    <div className="form-check d-flex align-items-center">
                                                        <input className="form-check-input me-3" type="radio" name="payment_method" id="payOnline" value="Online" disabled style={{ transform: 'scale(1.5)' }} />
                                                        <label className="form-check-label w-100" htmlFor="payOnline">
                                                            <div className="d-flex justify-content-between align-items-center">
                                                                <div>
                                                                    <h6 className="mb-0 fw-bold">Online Payment</h6>
                                                                    <small className="text-muted">Coming soon! Credit/Debit cards &amp; UPI.</small>
                                                                </div>
                                                                <i className="bi bi-credit-card fs-2 text-muted"></i>
                                                            </div>
                                                        </label>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="d-flex justify-content-between mt-4 border-top pt-4">
                                                <button type="button" className="btn btn-light px-4" onClick={() => nextStep(2)}><i className="bi bi-arrow-left me-2"></i> Back</button>
                                                <button type="submit" className="btn btn-success px-5 fs-5 shadow-sm" disabled={placing}>
                                                    {placing
                                                        ? <><span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span> Processing...</>
                                                        : <><i className="bi bi-check-circle me-2"></i> Place Order (₹{cart.finalTotal.toFixed(2)})</>}
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <ShopToast toast={toast} onClose={closeToast} />
        </div>
    );
};

export default Checkout;
