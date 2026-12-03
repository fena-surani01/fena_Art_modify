import React, { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';

// Ported from Art/admin/views/orders.ejs
const STATUSES = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Return Requested', 'Cancelled'];
const ROW_BORDER = { Cancelled: '#dc3545', Delivered: '#198754' };

const shortId = (id) => String(id).slice(-6).toUpperCase();
const fmtDate = (d) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

const Orders = () => {
    const [orders, setOrders] = useState(null);
    const [error, setError] = useState('');
    const [msg, setMsg] = useState(null); // { type, text }
    const [selected, setSelected] = useState(null);
    const [items, setItems] = useState(null); // null = loading, 'error' = failed

    useEffect(() => {
        axiosClient.get('/admin/orders')
            .then((res) => setOrders(res.data.orders))
            .catch(() => setError('Error loading orders'));
    }, []);

    const changeStatus = async (order, status) => {
        try {
            await axiosClient.put(`/admin/orders/${order._id}/status`, { status });
            setOrders((list) => list.map((o) => (o._id === order._id ? { ...o, status } : o)));
            setMsg({ type: 'success', text: 'Order status updated successfully' });
        } catch {
            setMsg({ type: 'danger', text: 'Failed to update status' });
        }
    };

    const viewDetails = (order) => {
        setSelected(order);
        setItems(null);
        axiosClient.get(`/admin/orders/${order._id}/items`)
            .then((res) => setItems(res.data.items))
            .catch(() => setItems('error'));
    };

    return (
        <>
            <div className="module-title">
                <h2 className="module-heading">Manage Orders</h2>
            </div>

            {msg && (
                <div className={`alert alert-${msg.type} alert-dismissible py-2`}>
                    {msg.text}
                    <button type="button" className="btn-close" onClick={() => setMsg(null)} aria-label="Close"></button>
                </div>
            )}

            <div className="table-card">
                <div className="table-header">
                    <h5>All Customer Orders</h5>
                </div>
                <div className="table-responsive">
                    <table className="table admin-table align-middle">
                        <thead>
                            <tr>
                                <th>Order ID</th>
                                <th>Customer</th>
                                <th>Amount</th>
                                <th>Payment</th>
                                <th>Status</th>
                                <th>Date</th>
                                <th>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {error ? (
                                <tr><td colSpan="7" className="text-center py-4 text-danger">{error}</td></tr>
                            ) : !orders ? (
                                <tr><td colSpan="7" className="text-center py-4"><div className="spinner-border spinner-border-sm text-dark"></div></td></tr>
                            ) : orders.length === 0 ? (
                                <tr><td colSpan="7" className="text-center py-4 text-muted">No orders found.</td></tr>
                            ) : orders.map((order) => (
                                <tr key={order._id} style={order.status === 'Cancelled' ? { opacity: 0.85 } : undefined}>
                                    <td className="fw-bold" style={{ borderLeft: `5px solid ${ROW_BORDER[order.status] || 'transparent'}` }}>
                                        #ORD-{shortId(order._id)}
                                    </td>
                                    <td>
                                        <div className="fw-bold">{order.user?.name || 'Deleted user'}</div>
                                        <div className="small text-muted">{order.phone_number || order.user?.email}</div>
                                    </td>
                                    <td className="fw-bold text-success">₹{order.total_amount}</td>
                                    <td><span className="badge bg-secondary">{order.payment_method}</span></td>
                                    <td>
                                        <select
                                            className="form-select form-select-sm fw-semibold"
                                            style={{ width: 150 }}
                                            value={order.status}
                                            onChange={(e) => changeStatus(order, e.target.value)}
                                            aria-label="Order status"
                                        >
                                            {/* keep statuses outside the dropdown list (e.g. Returned) visible */}
                                            {[...new Set([...STATUSES, order.status])].map((s) => <option key={s} value={s}>{s}</option>)}
                                        </select>
                                    </td>
                                    <td>
                                        <div className="fw-bold text-dark"><i className="bi bi-calendar3 me-1"></i>{fmtDate(order.createdAt)}</div>
                                        <div className="small text-muted mt-1"><i className="bi bi-truck me-1"></i>Est: {fmtDate(addDays(order.createdAt, 7))}</div>
                                    </td>
                                    <td>
                                        <button className="action-btn edit-btn" title="View Details" aria-label="View Details" onClick={() => viewDetails(order)}>
                                            <i className="bi bi-eye"></i>
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {selected && (
                <>
                    <div className="modal d-block" tabIndex="-1" role="dialog" onClick={() => setSelected(null)}>
                        <div className="modal-dialog modal-lg modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
                            <div className="modal-content border-0 shadow" style={{ borderRadius: 15 }}>
                                <div className="modal-header border-bottom-0 bg-light">
                                    <h5 className="modal-title fw-bold">Order #ORD-{shortId(selected._id)}</h5>
                                    <button type="button" className="btn-close" onClick={() => setSelected(null)} aria-label="Close"></button>
                                </div>
                                <div className="modal-body p-4">
                                    <div className="row mb-4 g-3">
                                        <div className="col-md-6">
                                            <h6 className="text-muted text-uppercase small fw-bold mb-2">Shipping Address</h6>
                                            <div className="p-3 bg-light rounded">
                                                <strong>{selected.user?.name}</strong><br />
                                                {selected.shipping_address}<br />
                                                {selected.shipping_city}, {selected.shipping_state} {selected.shipping_zip}<br />
                                                <i className="bi bi-telephone-fill me-1"></i> {selected.phone_number}
                                            </div>
                                        </div>
                                        <div className="col-md-6">
                                            <h6 className="text-muted text-uppercase small fw-bold mb-2">Payment Info</h6>
                                            <div className="p-3 bg-light rounded">
                                                <strong>Method:</strong> {selected.payment_method}<br />
                                                <strong>Payment Status:</strong>{' '}
                                                <span className={`badge ${selected.payment_status === 'Paid' ? 'bg-success' : 'bg-warning text-dark'}`}>{selected.payment_status}</span><br />
                                                <strong>Order Status:</strong> <span className="badge bg-dark">{orders.find((o) => o._id === selected._id)?.status}</span><br />
                                                <strong>Total Amount:</strong> <span className="fw-bold">₹{selected.total_amount}</span>
                                            </div>
                                        </div>
                                    </div>

                                    <h6 className="text-muted text-uppercase small fw-bold mb-3">Items Ordered</h6>
                                    <div className="table-responsive">
                                        <table className="table align-middle">
                                            <thead className="table-light">
                                                <tr><th>Item</th><th className="text-center">Qty</th><th className="text-end">Price</th></tr>
                                            </thead>
                                            <tbody>
                                                {items === null ? (
                                                    <tr><td colSpan="3" className="text-center"><div className="spinner-border spinner-border-sm text-dark"></div> Loading items...</td></tr>
                                                ) : items === 'error' ? (
                                                    <tr><td colSpan="3" className="text-center text-danger">Failed to load items.</td></tr>
                                                ) : items.length === 0 ? (
                                                    <tr><td colSpan="3" className="text-center text-muted">No items found for this order.</td></tr>
                                                ) : items.map((item, i) => (
                                                    <tr key={i}>
                                                        <td>
                                                            <div className="d-flex align-items-center">
                                                                {item.image_path
                                                                    ? <img src={item.image_path} alt={item.title} className="me-3" style={{ width: 40, height: 40, objectFit: 'cover', borderRadius: 5 }} />
                                                                    : <i className="bi bi-image me-3 fs-4 text-muted"></i>}
                                                                <div>
                                                                    <div className="fw-bold">{item.title}</div>
                                                                    <div className="small text-muted">{item.artist_name || 'Unknown Artist'}</div>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="text-center">{item.quantity}</td>
                                                        <td className="text-end fw-semibold">₹{item.price}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                                <div className="modal-footer border-top-0">
                                    <button type="button" className="btn btn-secondary" onClick={() => setSelected(null)}>Close</button>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="modal-backdrop fade show"></div>
                </>
            )}
        </>
    );
};

export default Orders;
