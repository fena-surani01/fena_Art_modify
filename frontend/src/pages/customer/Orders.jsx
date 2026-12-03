import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';
import '../../components/ReviewPrompt.css';
import { useDialog } from '../../components/DialogProvider';

// Ported from Art/user/views/orders.ejs (store orders + custom art requests)
const FILTERS = ['All', 'Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
const STEPS = [
    { status: 'Pending', label: 'Order Placed', icon: 'bi-cart-check' },
    { status: 'Processing', label: 'Processing', icon: 'bi-box-seam' },
    { status: 'Shipped', label: 'Shipped', icon: 'bi-truck' },
    { status: 'Delivered', label: 'Delivered', icon: 'bi-house-door' }
];
const RETURN_REASONS = [['Different Art', 'Different Art'], ['Defective product', 'Defective product'], ['Not Like', 'Not Like'], ['Other', 'Other Reason']];
const DEFAULT_IMG = '/images/default-art.svg';

const shortId = (id) => String(id).slice(-6).toUpperCase();
const longDate = (d) => new Date(d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
const shortDate = (d) => new Date(d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const openReview = (item) => window.dispatchEvent(new CustomEvent('open-review', { detail: item }));

const borderClass = (status, otherColor) => `border-start border-5 border-${status === 'Cancelled' ? 'danger' : status === 'Delivered' ? 'success' : otherColor}`;
const badgeClass = (status, other) => (status === 'Cancelled' ? 'bg-danger' : status === 'Delivered' ? 'bg-success' : other);

const Stars = ({ value }) => [1, 2, 3, 4, 5].map((i) => (
    <i key={i} className={`bi bi-star-fill ${i <= value ? '' : 'text-muted opacity-25'}`}></i>
));

const OrderCard = ({ order, onCancel, onReturn }) => {
    const stepIndex = STEPS.findIndex((s) => s.status === order.status);
    const progressWidth = stepIndex > 0 ? (stepIndex / 3) * 80 : 0; // 80% = space between left/right 10%
    const estDelivery = new Date(order.createdAt);
    estDelivery.setDate(estDelivery.getDate() + 5);
    const unreviewed = order.items.find((i) => !i.review_rating);
    const collapseId = `collapse-order-${order._id}`;

    return (
        <div className={`order-card ${borderClass(order.status, 'warning')}`}>
            <div className="order-header d-flex flex-wrap justify-content-between align-items-center" style={{ cursor: 'pointer' }}
                data-bs-toggle="collapse" data-bs-target={`#${collapseId}`} aria-expanded="false">
                <div>
                    <h5 className="fw-bold mb-1 text-dark d-flex align-items-center">
                        Order #ORD-{shortId(order._id)}
                        <i className="bi bi-chevron-down ms-2 fs-6 text-muted"></i>
                    </h5>
                    <small className="text-muted">Placed on {longDate(order.createdAt)}</small>
                </div>
                <div className="text-end mt-2 mt-sm-0">
                    <h4 className="text-dark fw-bold mb-0">₹{order.total_amount}</h4>
                    <span className={`badge ${badgeClass(order.status, 'bg-warning text-dark')} px-3 py-2 mt-1 shadow-sm`}>{order.status.toUpperCase()}</span>
                </div>
            </div>

            <div className="collapse" id={collapseId}>
                <div className="card-body p-4 p-md-5">
                    {order.status !== 'Cancelled' && (
                        <>
                            <div className="tracking-timeline d-none d-md-flex">
                                <div className="tracking-progress" style={{ width: `${progressWidth}%` }}></div>
                                {STEPS.map((s, idx) => (
                                    <div key={s.status} className={`timeline-step ${stepIndex >= idx ? 'completed' : ''} ${stepIndex === idx ? 'active' : ''}`}>
                                        <div className="timeline-icon"><i className={`bi ${s.icon}`}></i></div>
                                        <div className="timeline-text">{s.label}</div>
                                    </div>
                                ))}
                            </div>
                            <div className="text-center mb-4 mt-2">
                                {order.status === 'Delivered' ? null : order.status === 'Return Requested' ? (
                                    order.estimated_pickup && (
                                        <div className="badge bg-warning bg-opacity-10 text-dark border border-warning p-2 fs-6 rounded-pill shadow-sm">
                                            <i className="bi bi-truck text-warning me-2"></i>
                                            Estimated Pickup: <span className="fw-bold">{shortDate(order.estimated_pickup)}</span>
                                        </div>
                                    )
                                ) : (
                                    <div className="badge bg-light text-dark border p-2">
                                        <i className="bi bi-calendar-event text-primary me-2"></i>
                                        Estimated Delivery: <span className="fw-bold">{shortDate(estDelivery)}</span>
                                    </div>
                                )}
                            </div>
                        </>
                    )}

                    <div className="row mt-5">
                        <div className="col-md-7 mb-4 mb-md-0">
                            <div className="p-4 rounded-4 h-100" style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                                <h6 className="fw-bold text-uppercase text-muted small mb-3">Items Ordered</h6>
                                {order.items.length ? (
                                    <div className="list-group list-group-flush bg-transparent">
                                        {order.items.map((item, idx) => (
                                            <div key={idx} className="list-group-item bg-transparent px-0 py-3 d-flex align-items-center" style={{ borderColor: '#e2e8f0' }}>
                                                <img src={item.image_path || DEFAULT_IMG} alt={item.title} className="me-3 shadow-sm"
                                                    style={{ width: '70px', height: '70px', objectFit: 'cover', borderRadius: '10px' }} />
                                                <div className="flex-grow-1">
                                                    <h6 className="mb-0 fw-bold">{item.title}</h6>
                                                    <small className="text-muted">{item.artist_name || 'Unknown Artist'}</small>
                                                    <div className="mt-1 small"><span className="badge bg-secondary">{item.art_type || 'Art'}</span></div>
                                                </div>
                                                <div className="text-end">
                                                    <div className="fw-bold">₹{item.price}</div>
                                                    <small className="text-muted d-block mb-2">Qty: {item.quantity}</small>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : <p className="text-muted">No items found.</p>}
                            </div>
                        </div>

                        <div className="col-md-5">
                            <div className="bg-light p-4 rounded-4 h-100">
                                <h6 className="fw-bold text-uppercase text-muted small mb-3">Shipping Details</h6>
                                <p className="mb-1 fw-bold"><i className="bi bi-geo-alt-fill text-danger me-2"></i>Address</p>
                                <p className="text-muted small ms-4 mb-3">
                                    {order.shipping_address}<br />
                                    {order.shipping_city}, {order.shipping_state} {order.shipping_zip}
                                </p>
                                <p className="mb-1 fw-bold"><i className="bi bi-telephone-fill text-primary me-2"></i>Contact</p>
                                <p className="text-muted small ms-4 mb-4">{order.phone_number}</p>

                                {['Pending', 'Processing'].includes(order.status) && (
                                    <button className="btn btn-outline-danger w-100 mt-2 fw-semibold" onClick={() => onCancel(order)}>
                                        <i className="bi bi-x-circle me-2"></i> Cancel Order
                                    </button>
                                )}
                                <button className="btn btn-outline-primary w-100 mt-2 fw-semibold" onClick={() => onReturn(order)} disabled={order.status !== 'Delivered'}>
                                    <i className="bi bi-arrow-return-left me-2"></i> Return Order
                                </button>
                            </div>
                        </div>
                    </div>

                    {order.status === 'Delivered' && order.items.length > 0 && (unreviewed ? (
                        <div className="mt-4">
                            <button className="btn btn-dark w-100 py-3 rounded-4 fw-bold fs-5 shadow-sm review-btn-hover"
                                onClick={() => openReview({ order_id: order._id, art_id: unreviewed.art_id, title: unreviewed.title, image_path: unreviewed.image_path })}>
                                <i className="bi bi-star-fill text-warning me-2"></i> Leave a Review
                            </button>
                        </div>
                    ) : (
                        <div className="mt-4 p-4 rounded-4" style={{ backgroundColor: '#fdfdfd', border: '1px solid #e2e8f0' }}>
                            <h6 className="fw-bold text-uppercase text-muted small mb-3"><i className="bi bi-chat-quote-fill text-primary me-2"></i>Your Reviews</h6>
                            {order.items.filter((i) => i.review_rating).map((item, idx) => (
                                <div key={idx} className={`mb-3 pb-3 ${order.items.length > 1 ? 'border-bottom' : ''}`}>
                                    <div className="d-flex justify-content-between mb-2">
                                        <div className="fw-bold text-dark">{item.title}</div>
                                        <div className="text-warning"><Stars value={item.review_rating} /></div>
                                    </div>
                                    {item.review_comment && <p className="text-muted small mb-0 fst-italic">"{item.review_comment}"</p>}
                                </div>
                            ))}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

const CustomCard = ({ req }) => (
    <div className={`order-card ${borderClass(req.status, 'primary')}`}>
        <div className="order-header d-flex flex-wrap justify-content-between align-items-center">
            <div>
                <h5 className="fw-bold mb-1 text-dark d-flex align-items-center">
                    Custom Request #REQ-{shortId(req._id)}
                    {req.reference_image && <i className="bi bi-image ms-2 fs-6 text-muted" title="Reference Image Attached"></i>}
                </h5>
                <small className="text-muted">Requested on {longDate(req.createdAt)}</small>
            </div>
            <div className="text-end mt-2 mt-sm-0">
                <h4 className="text-dark fw-bold mb-0">₹{req.estimated_price}</h4>
                <span className={`badge ${badgeClass(req.status, 'bg-primary')} px-3 py-2 mt-1 shadow-sm`}>{req.status.toUpperCase()}</span>
            </div>
        </div>
        <div className="card-body p-4 p-md-5">
            <div className="row">
                <div className="col-md-6 mb-4 mb-md-0">
                    <h6 className="fw-bold text-muted mb-3">REQUEST DETAILS</h6>
                    <ul className="list-unstyled mb-0">
                        <li className="mb-2"><i className="bi bi-arrows-fullscreen text-secondary me-2"></i> <strong>Size:</strong> {req.size}</li>
                        <li className="mb-2"><i className="bi bi-palette text-secondary me-2"></i> <strong>Format:</strong> {req.format}</li>
                        <li><i className="bi bi-person text-secondary me-2"></i> <strong>Subjects:</strong> {req.qty}</li>
                    </ul>
                </div>
                <div className="col-md-6">
                    <h6 className="fw-bold text-muted mb-3">INSTRUCTIONS</h6>
                    <p className="text-secondary bg-light p-3 rounded" style={{ fontFamily: "'Caveat', cursive", fontSize: '1.3rem' }}>
                        {req.description || 'No special instructions provided.'}
                    </p>
                </div>
            </div>

            {req.status === 'Delivered' && (req.rating ? (
                <div className="mt-4 p-4 rounded-4" style={{ backgroundColor: '#fdfdfd', border: '1px solid #e2e8f0' }}>
                    <h6 className="fw-bold text-uppercase text-muted small mb-3"><i className="bi bi-chat-quote-fill text-primary me-2"></i>Your Review</h6>
                    <div className="d-flex justify-content-between align-items-center mb-2">
                        <div className="fw-bold text-dark">Custom Artwork #REQ-{shortId(req._id)}</div>
                        <div className="text-warning fs-5"><Stars value={req.rating} /></div>
                    </div>
                    {req.customer_review && <p className="text-muted small mb-0 fst-italic">"{req.customer_review}"</p>}
                </div>
            ) : (
                <div className="mt-4">
                    <button className="btn btn-dark w-100 py-3 rounded-4 fw-bold fs-5 shadow-sm review-btn-hover"
                        onClick={() => openReview({ custom_request_id: req._id, title: `Custom Art #REQ-${shortId(req._id)}`, image_path: req.reference_image })}>
                        <i className="bi bi-star-fill text-warning me-2"></i> Leave a Review
                    </button>
                </div>
            ))}
        </div>
    </div>
);

const ReturnModal = ({ order, onClose, onDone }) => {
    const dialog = useDialog();
    const [reason, setReason] = useState('');
    const [otherReason, setOtherReason] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const submit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            const { data } = await axiosClient.post(`/orders/${order._id}/return`, { reason, other_reason: otherReason });
            onClose();
            dialog.alert({ title: 'Return Requested!', message: `Your return has been requested successfully.\nEstimated Pickup: ${data.estimated_pickup}`, variant: 'success', icon: 'bi-truck' });
            onDone();
        } catch (err) {
            dialog.alert({ title: 'Error', message: err.response?.data?.message || 'Failed to request return', variant: 'danger' });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <>
            <div className="modal d-block" tabIndex="-1" role="dialog" aria-modal="true">
                <div className="modal-dialog modal-dialog-centered">
                    <div className="modal-content border-0 shadow" style={{ borderRadius: '15px' }}>
                        <div className="modal-header border-bottom-0 bg-light rounded-top-4">
                            <h5 className="modal-title fw-bold">Return Order <span className="text-primary">#ORD-{shortId(order._id)}</span></h5>
                            <button type="button" className="btn-close" aria-label="Close" onClick={onClose}></button>
                        </div>
                        <div className="modal-body p-4">
                            <form onSubmit={submit}>
                                <div className="mb-4">
                                    <label htmlFor="returnReason" className="form-label fw-bold text-muted small text-uppercase">Reason for Return</label>
                                    <select id="returnReason" className="form-select form-select-lg" value={reason} onChange={(e) => setReason(e.target.value)} required>
                                        <option value="" disabled>Select a reason...</option>
                                        {RETURN_REASONS.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
                                    </select>
                                </div>
                                {reason === 'Other' && (
                                    <div className="mb-4">
                                        <label htmlFor="otherReason" className="form-label fw-bold text-muted small text-uppercase">Please specify</label>
                                        <textarea id="otherReason" className="form-control" rows="3" placeholder="Describe the issue..." required
                                            value={otherReason} onChange={(e) => setOtherReason(e.target.value)} />
                                    </div>
                                )}
                                <button type="submit" className="btn btn-primary w-100 py-3 rounded-pill fw-bold" disabled={submitting}>
                                    {submitting ? <><span className="spinner-border spinner-border-sm me-2"></span>Processing...</> : 'Submit Return Request'}
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
            <div className="modal-backdrop fade show"></div>
        </>
    );
};

const Orders = () => {
    const dialog = useDialog();
    const [orders, setOrders] = useState([]);
    const [customRequests, setCustomRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [tab, setTab] = useState('order');
    const [filter, setFilter] = useState('All');
    const [returnOrder, setReturnOrder] = useState(null);

    const load = useCallback(() => axiosClient.get('/orders')
        .then(({ data }) => {
            setOrders(data.orders || []);
            setCustomRequests(data.customRequests || []);
        })
        .catch(console.error)
        .finally(() => setLoading(false)), []);

    useEffect(() => {
        load();
        window.addEventListener('review-submitted', load); // ReviewPrompt fires this
        return () => window.removeEventListener('review-submitted', load);
    }, [load]);

    const cancelOrder = async (order) => {
        if (!(await dialog.confirm({ title: 'Cancel order?', message: 'Are you sure you want to cancel this order? This action cannot be undone.', confirmText: 'Yes, Cancel', cancelText: 'Keep Order' }))) return;
        try {
            const { data } = await axiosClient.put(`/orders/${order._id}/cancel`);
            dialog.alert({ title: 'Order Cancelled', message: data.message, variant: 'success' });
            load();
        } catch (err) {
            dialog.alert({ title: 'Error', message: err.response?.data?.message || 'An error occurred. Please try again later.', variant: 'danger' });
        }
    };

    const switchTab = (next) => { setTab(next); setFilter('All'); };

    const list = (tab === 'order' ? orders : customRequests).filter((o) => filter === 'All' || o.status === filter);
    const isCustom = tab === 'custom';

    return (
        <div style={{ backgroundColor: '#f4f6f8' }}>
            <section className="container py-5">
                <div className="text-center mb-5">
                    <h2 className="section-title">My <span className="section-highlight">Orders</span></h2>
                </div>

                <div className="d-flex justify-content-center mb-4 flex-wrap gap-3 align-items-center">
                    <ul className="nav nav-pills order-tabs">
                        <li className="nav-item"><button type="button" className={`nav-link ${tab === 'order' ? 'active' : ''}`} onClick={() => switchTab('order')}>Order Art</button></li>
                        <li className="nav-item"><button type="button" className={`nav-link ${isCustom ? 'active' : ''}`} onClick={() => switchTab('custom')}>Custom Art</button></li>
                    </ul>
                    <div className="dropdown">
                        <button className="btn btn-outline-dark dropdown-toggle" type="button" data-bs-toggle="dropdown" aria-expanded="false"
                            style={{ borderRadius: '50px', padding: '8px 20px', fontWeight: 500 }}>
                            Filter: <span>{filter}</span>
                        </button>
                        <ul className="dropdown-menu shadow border-0">
                            {FILTERS.map((f) => (
                                <li key={f}><button type="button" className="dropdown-item py-2" onClick={() => setFilter(f)}>{f}</button></li>
                            ))}
                        </ul>
                    </div>
                </div>

                <div className="row justify-content-center">
                    <div className="col-lg-10">
                        {loading ? (
                            <div className="text-center py-5"><div className="spinner-border text-dark" role="status"></div></div>
                        ) : list.length ? (
                            isCustom
                                ? list.map((r) => <CustomCard key={r._id} req={r} />)
                                : list.map((o) => <OrderCard key={o._id} order={o} onCancel={cancelOrder} onReturn={setReturnOrder} />)
                        ) : !isCustom && !orders.length ? (
                            <div className="text-center py-5">
                                <i className="bi bi-box2 text-muted" style={{ fontSize: '5rem' }}></i>
                                <h3 className="mt-4 text-secondary">You haven't placed any orders yet</h3>
                                <p className="text-muted mb-4">Discover beautiful artworks and create your first masterpiece order today.</p>
                                <Link to="/" className="btn art-btn px-4 py-2 fs-5">Browse Artworks</Link>
                            </div>
                        ) : (
                            <div className="text-center py-5">
                                <i className={`bi ${isCustom ? 'bi-brush' : 'bi-search'} text-muted`} style={{ fontSize: '4rem' }}></i>
                                <h4 className="mt-4 text-secondary">No {isCustom ? 'requests' : 'orders'} found</h4>
                                <p className="text-muted">You have no {isCustom ? 'custom requests' : 'orders'} matching this filter.</p>
                            </div>
                        )}
                    </div>
                </div>
            </section>

            {returnOrder && <ReturnModal order={returnOrder} onClose={() => setReturnOrder(null)} onDone={load} />}
        </div>
    );
};

export default Orders;
