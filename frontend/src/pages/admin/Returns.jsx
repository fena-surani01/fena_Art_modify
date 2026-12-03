import React, { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';

// Ported from Art/admin/views/returns.ejs
const STATUSES = ['Pending', 'Approved', 'Picked Up', 'Refunded', 'Rejected'];
const ROW_BORDER = { Approved: '#198754', Refunded: '#198754', Rejected: '#dc3545' };

const shortId = (id) => String(id).slice(-6).toUpperCase();
const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '-');

const Returns = () => {
    const [returns, setReturns] = useState(null);
    const [error, setError] = useState('');
    const [msg, setMsg] = useState(null);

    useEffect(() => {
        axiosClient.get('/admin/returns')
            .then((res) => setReturns(res.data.returns))
            .catch(() => setError('Error loading returns'));
    }, []);

    const changeStatus = async (ret, status) => {
        try {
            await axiosClient.put(`/admin/returns/${ret._id}/status`, { status });
            setReturns((list) => list.map((r) => (r._id === ret._id ? { ...r, status } : r)));
            setMsg({ type: 'success', text: 'Return status updated successfully' });
        } catch {
            setMsg({ type: 'danger', text: 'Failed to update status' });
        }
    };

    return (
        <>
            <div className="module-title">
                <h2 className="module-heading">Manage Returns</h2>
            </div>

            {msg && (
                <div className={`alert alert-${msg.type} alert-dismissible py-2`}>
                    {msg.text}
                    <button type="button" className="btn-close" onClick={() => setMsg(null)} aria-label="Close"></button>
                </div>
            )}

            <div className="table-card">
                <div className="table-header">
                    <h5>All Return Requests</h5>
                </div>
                <div className="table-responsive">
                    <table className="table admin-table align-middle">
                        <thead>
                            <tr>
                                <th>Return ID</th>
                                <th>Order ID</th>
                                <th>Customer</th>
                                <th>Reason</th>
                                <th>Status</th>
                                <th>Est. Pickup</th>
                                <th>Requested Date</th>
                            </tr>
                        </thead>
                        <tbody>
                            {error ? (
                                <tr><td colSpan="7" className="text-center py-4 text-danger">{error}</td></tr>
                            ) : !returns ? (
                                <tr><td colSpan="7" className="text-center py-4"><div className="spinner-border spinner-border-sm text-dark"></div></td></tr>
                            ) : returns.length === 0 ? (
                                <tr><td colSpan="7" className="text-center py-4 text-muted">No returns found.</td></tr>
                            ) : returns.map((ret) => (
                                <tr key={ret._id}>
                                    <td className="fw-bold" style={{ borderLeft: `5px solid ${ROW_BORDER[ret.status] || 'transparent'}` }}>
                                        #RET-{shortId(ret._id)}
                                    </td>
                                    <td className="fw-bold">{ret.order ? `#ORD-${shortId(ret.order._id)}` : '-'}</td>
                                    <td>
                                        <div className="fw-bold">{ret.user?.name || 'Deleted user'}</div>
                                        <div className="small text-muted">{ret.order?.phone_number || ret.user?.email}</div>
                                    </td>
                                    <td>
                                        <div className="fw-bold">{ret.reason}</div>
                                        {ret.reason === 'Other' && <div className="small text-muted fst-italic">"{ret.other_reason}"</div>}
                                    </td>
                                    <td>
                                        <select
                                            className="form-select form-select-sm fw-semibold"
                                            style={{ width: 140 }}
                                            value={ret.status}
                                            onChange={(e) => changeStatus(ret, e.target.value)}
                                            aria-label="Return status"
                                        >
                                            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                                        </select>
                                    </td>
                                    <td><div className="fw-bold text-dark"><i className="bi bi-truck me-1"></i>{fmtDate(ret.estimated_pickup)}</div></td>
                                    <td><div className="small text-muted"><i className="bi bi-calendar3 me-1"></i>{fmtDate(ret.createdAt)}</div></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </>
    );
};

export default Returns;
