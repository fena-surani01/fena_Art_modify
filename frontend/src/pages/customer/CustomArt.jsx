import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import fileToDataUrl from '../../utils/fileToDataUrl';
import './CustomerPages.css';

// Ported from Art/user/views/customArt.ejs (3-step wizard: Details, Shipping, Review)
const inr = (n) => '₹' + n.toLocaleString('en-IN');
const STEPS = ['Details', 'Shipping', 'Review'];

const CustomArt = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [step, setStep] = useState(1);
    const [priceTable, setPriceTable] = useState(null);
    const [locations, setLocations] = useState(null); // null = not available, free-text inputs instead
    const [file, setFile] = useState(null);
    const [form, setForm] = useState({
        size: '', qty: 1, format: '', description: '',
        shipping_address: user?.address || '',
        shipping_state: user?.state || '',
        shipping_city: user?.city || '',
        shipping_zip: user?.zip_code || '',
        phone_number: user?.phone_number || ''
    });
    const [toast, setToast] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        axiosClient.get('/custom-art/price-table').then((res) => setPriceTable(res.data.priceTable)).catch(() => {});
        // Expected: { states: [{ _id, state_name, cities: [{ _id, city_name }] }] }; any failure keeps text inputs
        axiosClient.get('/locations').then((res) => setLocations(res.data.states || null)).catch(() => {});
    }, []);

    useEffect(() => {
        if (!toast) return undefined;
        const t = setTimeout(() => setToast(null), 4000);
        return () => clearTimeout(t);
    }, [toast]);

    const showToast = (message, type) => setToast({ message, type });
    const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

    // Display only; the server recomputes the price from size/format/qty
    const qty = parseInt(form.qty, 10) || 1;
    const base = priceTable && form.size && form.format
        ? priceTable.formats[form.format] * priceTable.sizes[form.size] * qty : 0;
    const shippingFee = priceTable && base > 0 && base <= priceTable.freeShippingAbove ? priceTable.shippingFee : 0;

    const cities = locations?.find((s) => s.state_name === form.shipping_state)?.cities || [];

    const toStep2 = () => {
        if (!file) return showToast('Please upload a reference image.', 'danger');
        if (!form.size) return showToast('Please select an artwork size.', 'danger');
        if (!form.qty || form.qty < 1) return showToast('Please enter a valid number of subjects.', 'danger');
        if (!form.format) return showToast('Please select an artwork style.', 'danger');
        if (!form.description.trim()) return showToast('Please provide special instructions.', 'danger');
        setStep(2);
    };

    const toStep3 = () => {
        const fields = ['shipping_address', 'shipping_city', 'shipping_state', 'shipping_zip', 'phone_number'];
        if (fields.some((k) => !String(form[k]).trim())) return showToast('Please fill in all shipping details.', 'danger');
        setStep(3);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            const reference_image = await fileToDataUrl(file);
            const res = await axiosClient.post('/custom-art', { ...form, qty, reference_image, payment_method: 'COD' });
            showToast(res.data.message || 'Custom Art Request Submitted Successfully!', 'success');
            setTimeout(() => navigate('/orders'), 2000); // old page redirected to the orders page
        } catch (error) {
            showToast(error.response?.data?.message || 'Something went wrong', 'danger');
            setSubmitting(false);
        }
    };

    return (
        <>
            <section className="hero-section text-center">
                <div className="container">
                    <h1 className="hero-title text-dark mb-3" style={{ fontSize: '72px' }}>
                        Bring Your <span style={{ color: '#FC787D' }}>Vision</span> to Life
                    </h1>
                    <p className="fs-5 text-secondary" style={{ fontFamily: "'Inter', sans-serif" }}>Request a bespoke masterpiece hand-drawn just for you.</p>
                </div>
                <div className="hero-curve"></div>
            </section>

            <section className="container pb-5 mb-5">
                <div className="row justify-content-center">
                    <div className="col-lg-9">
                        <div className="ca-form-card">
                            {/* Progress Indicator */}
                            <div className="d-flex justify-content-between align-items-center mb-5 position-relative">
                                <div className="position-absolute top-50 start-0 end-0 translate-middle-y bg-light" style={{ height: '4px', zIndex: 1 }}>
                                    <div className="bg-dark" style={{ height: '100%', width: `${(step - 1) * 50}%`, transition: '0.3s' }}></div>
                                </div>
                                {STEPS.map((label, i) => (
                                    <div key={label} className="position-relative bg-white px-2" style={{ zIndex: 2 }}>
                                        <button type="button" className={`btn rounded-circle shadow-sm ${step > i ? 'btn-dark' : 'btn-light border'}`} style={{ width: '40px', height: '40px' }} tabIndex={-1}>{i + 1}</button>
                                        <div className={`small fw-bold mt-1 text-center ${step > i ? 'text-dark' : 'text-muted'}`}>{label}</div>
                                    </div>
                                ))}
                            </div>

                            <form onSubmit={handleSubmit} noValidate>
                                {step === 1 && (
                                    <div>
                                        <h3 className="fw-bold mb-4 border-bottom pb-3">Order Details</h3>

                                        <div className="mb-4">
                                            <label className="form-label ca-label d-block">Reference Image (Required)</label>
                                            <label className="ca-file-upload w-100" style={file ? { borderColor: '#198754' } : undefined}>
                                                <i className="bi bi-cloud-arrow-up fs-1 text-muted mb-2"></i>
                                                <div className="fw-bold text-dark">Click to upload your photo</div>
                                                <div className="small text-muted mt-1">High quality images yield the best portraits</div>
                                                <input type="file" className="d-none" accept="image/png,image/jpeg,image/webp,image/gif"
                                                    onChange={(e) => e.target.files?.[0] && setFile(e.target.files[0])} />
                                            </label>
                                            {file && (
                                                <div className="text-success small mt-2 fw-bold">
                                                    <i className="bi bi-check-circle-fill me-1"></i> {file.name} attached
                                                </div>
                                            )}
                                        </div>

                                        <div className="row g-4 mb-4">
                                            <div className="col-md-6">
                                                <label className="form-label ca-label" htmlFor="art_size">Artwork Size</label>
                                                <select className="form-select form-select-lg" id="art_size" value={form.size} onChange={set('size')}>
                                                    <option value="" disabled>Select Size</option>
                                                    <option value="A4">A4 Size (Standard)</option>
                                                    <option value="A3">A3 Size (Large)</option>
                                                    <option value="A2">A2 Size (Extra Large)</option>
                                                </select>
                                            </div>
                                            <div className="col-md-6">
                                                <label className="form-label ca-label" htmlFor="qty">Number of Subjects (Faces/Figures)</label>
                                                <input type="number" className="form-control form-control-lg" id="qty" min="1" max="10" value={form.qty} onChange={set('qty')} />
                                            </div>
                                        </div>

                                        <div className="mb-4">
                                            <label className="form-label ca-label mb-3">Artwork Style</label>
                                            <div className="row g-3">
                                                <div className="col-md-6">
                                                    <label className="w-100">
                                                        <input type="radio" name="format" value="Black & White" className="ca-radio" checked={form.format === 'Black & White'} onChange={set('format')} />
                                                        <div className="ca-option-card">
                                                            <i className="bi bi-pencil-fill fs-3 d-block mb-2 text-secondary"></i>
                                                            Graphite / Charcoal (Black &amp; White)
                                                        </div>
                                                    </label>
                                                </div>
                                                <div className="col-md-6">
                                                    <label className="w-100">
                                                        <input type="radio" name="format" value="Color" className="ca-radio" checked={form.format === 'Color'} onChange={set('format')} />
                                                        <div className="ca-option-card">
                                                            <i className="bi bi-palette-fill fs-3 d-block mb-2" style={{ color: '#FC787D' }}></i>
                                                            Watercolor / Colored Pencil (Color)
                                                        </div>
                                                    </label>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="mb-5">
                                            <label className="form-label ca-label" htmlFor="description">Special Instructions (Required)</label>
                                            <textarea className="form-control" id="description" rows="4" placeholder="Tell us exactly what you want..." value={form.description} onChange={set('description')}></textarea>
                                        </div>

                                        <div className="row align-items-center bg-light p-4 rounded-4">
                                            <div className="col-md-6 mb-3 mb-md-0 text-center text-md-start">
                                                <div className="text-muted fw-bold text-uppercase small">Estimated Base Price</div>
                                                <div className="ca-price-value">{inr(base)}</div>
                                                <small className="text-secondary">*Final price may vary based on complexity</small>
                                            </div>
                                            <div className="col-md-6 text-center text-md-end">
                                                <button type="button" className="btn btn-dark btn-lg px-5 py-3 rounded-pill fw-bold shadow" onClick={toStep2}>
                                                    Proceed to Shipping <i className="bi bi-arrow-right ms-2"></i>
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {step === 2 && (
                                    <div>
                                        <h3 className="fw-bold mb-4 border-bottom pb-3">Shipping &amp; Contact</h3>
                                        <div className="mb-4">
                                            <label className="form-label ca-label" htmlFor="shipping_address">Delivery Address (Required)</label>
                                            <textarea className="form-control form-control-lg" id="shipping_address" rows="3" placeholder="Enter full address" value={form.shipping_address} onChange={set('shipping_address')}></textarea>
                                        </div>
                                        <div className="row g-4 mb-4">
                                            <div className="col-md-4">
                                                <label className="form-label ca-label" htmlFor="shipping_state">State (Required)</label>
                                                {locations ? (
                                                    <select className="form-select form-select-lg" id="shipping_state" value={form.shipping_state}
                                                        onChange={(e) => setForm((f) => ({ ...f, shipping_state: e.target.value, shipping_city: '' }))}>
                                                        <option value="" disabled>Select a State...</option>
                                                        {locations.map((s) => <option key={s._id} value={s.state_name}>{s.state_name}</option>)}
                                                    </select>
                                                ) : (
                                                    <input type="text" className="form-control form-control-lg" id="shipping_state" value={form.shipping_state} onChange={set('shipping_state')} />
                                                )}
                                            </div>
                                            <div className="col-md-4">
                                                <label className="form-label ca-label" htmlFor="shipping_city">City (Required)</label>
                                                {locations ? (
                                                    <select className="form-select form-select-lg" id="shipping_city" value={form.shipping_city} onChange={set('shipping_city')} disabled={!form.shipping_state}>
                                                        <option value="" disabled>Select a City...</option>
                                                        {cities.map((c) => <option key={c._id} value={c.city_name}>{c.city_name}</option>)}
                                                    </select>
                                                ) : (
                                                    <input type="text" className="form-control form-control-lg" id="shipping_city" value={form.shipping_city} onChange={set('shipping_city')} />
                                                )}
                                            </div>
                                            <div className="col-md-4">
                                                <label className="form-label ca-label" htmlFor="shipping_zip">ZIP/PIN Code (Required)</label>
                                                <input type="text" className="form-control form-control-lg" id="shipping_zip" value={form.shipping_zip} onChange={set('shipping_zip')} />
                                            </div>
                                        </div>
                                        <div className="mb-5">
                                            <label className="form-label ca-label" htmlFor="phone_number">Phone Number (Required)</label>
                                            <input type="tel" className="form-control form-control-lg" id="phone_number" placeholder="+91 XXXXX XXXXX" value={form.phone_number} onChange={set('phone_number')} />
                                        </div>
                                        <div className="d-flex justify-content-between align-items-center">
                                            <button type="button" className="btn btn-outline-secondary btn-lg rounded-pill px-4" onClick={() => setStep(1)}>
                                                <i className="bi bi-arrow-left me-2"></i> Back
                                            </button>
                                            <button type="button" className="btn btn-dark btn-lg px-5 py-3 rounded-pill fw-bold shadow" onClick={toStep3}>
                                                Review Order <i className="bi bi-arrow-right ms-2"></i>
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {step === 3 && (
                                    <div>
                                        <h3 className="fw-bold mb-4 border-bottom pb-3">Review &amp; Payment</h3>
                                        <div className="card bg-light border-0 rounded-4 mb-4">
                                            <div className="card-body p-4">
                                                <h5 className="fw-bold mb-3">Order Summary</h5>
                                                <div className="d-flex justify-content-between mb-2">
                                                    <span className="text-secondary">Base Artwork Price</span>
                                                    <span className="fw-bold">{inr(base)}</span>
                                                </div>
                                                <div className="d-flex justify-content-between mb-3 border-bottom pb-3">
                                                    <span className="text-secondary">Shipping &amp; Handling</span>
                                                    <span className="fw-bold">{inr(shippingFee)}</span>
                                                </div>
                                                <div className="d-flex justify-content-between align-items-center">
                                                    <span className="fs-5 fw-bold">Total Estimated Amount</span>
                                                    <span className="fs-3 fw-bold text-dark">{inr(base + shippingFee)}</span>
                                                </div>
                                                <div className="small text-muted mt-2 text-end">*Subject to artist confirmation</div>
                                            </div>
                                        </div>

                                        <div className="mb-5">
                                            <h5 className="fw-bold mb-3">Select Payment Method</h5>
                                            <div className="row g-3">
                                                <div className="col-md-6">
                                                    <label className="w-100" style={{ cursor: 'not-allowed', opacity: 0.6 }}>
                                                        <input type="radio" name="payment_method" value="Card" className="ca-radio" disabled />
                                                        <div className="ca-option-card text-start px-4 py-3">
                                                            <div className="d-flex align-items-center">
                                                                <i className="bi bi-credit-card-2-front fs-3 me-3 text-muted"></i>
                                                                <div>
                                                                    <div className="fw-bold">Online Payment</div>
                                                                    <div className="small text-muted">Coming soon!</div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </label>
                                                </div>
                                                <div className="col-md-6">
                                                    <label className="w-100">
                                                        <input type="radio" name="payment_method" value="COD" className="ca-radio" checked readOnly />
                                                        <div className="ca-option-card text-start px-4 py-3">
                                                            <div className="d-flex align-items-center">
                                                                <i className="bi bi-cash-stack fs-3 me-3 text-success"></i>
                                                                <div>
                                                                    <div className="fw-bold">Cash on Delivery</div>
                                                                    <div className="small text-muted">Pay when delivered</div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </label>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="d-flex justify-content-between align-items-center">
                                            <button type="button" className="btn btn-outline-secondary btn-lg rounded-pill px-4" onClick={() => setStep(2)} disabled={submitting}>
                                                <i className="bi bi-arrow-left me-2"></i> Back
                                            </button>
                                            <button type="submit" className="btn btn-dark btn-lg px-5 py-3 rounded-pill fw-bold shadow" disabled={submitting}>
                                                {submitting
                                                    ? <><span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Submitting...</>
                                                    : <>Confirm &amp; Pay <i className="bi bi-check2-circle ms-2"></i></>}
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </form>
                        </div>
                    </div>
                </div>
            </section>

            {toast && (
                <div className="toast-container position-fixed bottom-0 end-0 p-3" style={{ zIndex: 1055 }}>
                    <div className="toast show" role="alert" aria-live="assertive" aria-atomic="true">
                        <div className={`toast-header text-white bg-${toast.type}`}>
                            <i className="bi bi-bell-fill me-2"></i>
                            <strong className="me-auto">{toast.type === 'success' ? 'Success' : 'Error'}</strong>
                            <button type="button" className="btn-close btn-close-white" aria-label="Close" onClick={() => setToast(null)}></button>
                        </div>
                        <div className="toast-body">{toast.message}</div>
                    </div>
                </div>
            )}
        </>
    );
};

export default CustomArt;
