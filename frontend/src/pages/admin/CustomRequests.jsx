import React, { useEffect, useRef, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';

// Ported from Art/admin/views/customRequests.ejs (admin + artist views)
const STATUSES = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
const ARTIST_STATUSES = ['Assigned', 'In Progress', 'Completed'];

// Same short id the backend uses in notifications
const reqNo = (id) => String(id).slice(-6).toUpperCase();

const artistBadge = (s) =>
    s === 'Completed' ? 'bg-success text-white' : s === 'In Progress' ? 'bg-warning text-dark' : 'bg-info text-dark';

// Page-only styles from the old view (row status stripe + blink for unseen requests)
const pageCss = `
.cr-row-cancelled { background-color: rgba(220,53,69,.03); opacity: .85; }
.cr-row-cancelled td:first-child { border-left: 5px solid #dc3545; }
.cr-row-completed { background-color: rgba(25,135,84,.04); }
.cr-row-completed td:first-child { border-left: 5px solid #198754; }
@keyframes crBlink { 0%,100% { background-color: rgba(253,126,20,.15); } 50% { background-color: #fff; } }
.cr-blink td { animation: crBlink 1.5s ease-in-out 4; }
`;

const CustomRequests = () => {
    const { user } = useAuth();
    const isArtist = user?.role === 'artist';

    const [requests, setRequests] = useState([]);
    const [artists, setArtists] = useState([]);
    const [loading, setLoading] = useState(true);
    const [alert, setAlert] = useState(null); // { type, text }
    const [busy, setBusy] = useState(null); // id of the row being saved
    const [statusEdits, setStatusEdits] = useState({}); // unsaved select values per row
    const [descReq, setDescReq] = useState(null);
    const [assignReq, setAssignReq] = useState(null);
    const [artistId, setArtistId] = useState('');
    const assignClose = useRef(null);

    const load = async () => {
        try {
            const { data } = await axiosClient.get('/admin/custom-requests');
            setRequests(data.requests || []);
            setArtists(data.artists || []);
            setStatusEdits({});
        } catch (err) {
            setAlert({ type: 'danger', text: err.response?.data?.message || 'Error loading custom requests' });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/set-state-in-effect -- async fetch, state set after await

    const show = (type, text) => setAlert({ type, text });

    // Shared save for status / artist-status / assign
    const save = async (id, path, body, okText) => {
        setBusy(id);
        try {
            const { data } = await axiosClient.put(`/admin/custom-requests/${id}/${path}`, body);
            show('success', data.message || okText);
            await load();
            return true;
        } catch (err) {
            show('danger', err.response?.data?.message || 'An error occurred.');
            return false;
        } finally {
            setBusy(null);
        }
    };

    const assign = async () => {
        if (!artistId) return show('warning', 'Please select an artist to assign.');
        if (await save(assignReq._id, 'assign', { artist_id: artistId }, 'Artist assigned successfully.')) {
            assignClose.current?.click();
        }
    };

    const toggleGallery = async (r, checked) => {
        setRequests((list) => list.map((x) => (x._id === r._id ? { ...x, show_in_gallery: checked } : x)));
        try {
            await axiosClient.put(`/admin/custom-requests/${r._id}/toggle-gallery`, { show_in_gallery: checked });
            show('success', checked ? 'Added to gallery.' : 'Removed from gallery.');
        } catch (err) {
            setRequests((list) => list.map((x) => (x._id === r._id ? { ...x, show_in_gallery: !checked } : x))); // revert
            show('danger', err.response?.data?.message || 'Failed to update.');
        }
    };

    const editVal = (r, field) => statusEdits[r._id] ?? r[field];
    const setEdit = (id, v) => setStatusEdits((e) => ({ ...e, [id]: v }));
    const spinner = <span className="spinner-border spinner-border-sm"></span>;

    return (
        <>
            <style>{pageCss}</style>
            <div className="module-title">
                <h2 className="module-heading">Manage Custom Artwork</h2>
            </div>

            {alert && (
                <div className={`alert alert-${alert.type} alert-dismissible`} role="alert">
                    {alert.text}
                    <button type="button" className="btn-close" onClick={() => setAlert(null)} aria-label="Close"></button>
                </div>
            )}

            <div className="table-card">
                <div className="table-header">
                    <h5>All Custom Artwork Requests</h5>
                </div>

                <div className="table-responsive">
                    <table className="table admin-table table-hover align-middle">
                        <thead>
                            <tr>
                                <th>Request ID</th>
                                <th>Customer</th>
                                <th>Ref Image</th>
                                <th>Details</th>
                                <th>{isArtist ? 'Qty' : 'Price/Qty'}</th>
                                {isArtist ? <th>Status</th> : (
                                    <>
                                        <th>Approved</th>
                                        <th>Artist Status</th>
                                        <th>Status</th>
                                        <th>Action</th>
                                    </>
                                )}
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan="9" className="text-center py-5">{spinner}</td></tr>
                            ) : requests.length === 0 ? (
                                <tr>
                                    <td colSpan="9" className="text-center py-5">
                                        <i className="bi bi-brush text-muted" style={{ fontSize: '3rem' }}></i>
                                        <h5 className="mt-3 text-secondary">No Custom Requests Found</h5>
                                    </td>
                                </tr>
                            ) : requests.map((r) => {
                                const rowClass = [
                                    r.status === 'Cancelled' ? 'cr-row-cancelled' : r.status === 'Completed' ? 'cr-row-completed' : '',
                                    !isArtist && !r.is_seen_by_admin ? 'cr-blink' : ''
                                ].join(' ');
                                return (
                                    <tr key={r._id} className={rowClass}>
                                        <td className="fw-bold">#REQ-{reqNo(r._id)}</td>
                                        <td>
                                            <div className="fw-bold">{r.user?.name || 'Deleted user'}</div>
                                            <div className="small text-muted">{r.user?.email}</div>
                                            <div className="small text-muted mt-1"><i className="bi bi-clock"></i> {new Date(r.createdAt).toLocaleDateString()}</div>
                                        </td>
                                        <td>
                                            {r.reference_image ? (
                                                <a href={r.reference_image} target="_blank" rel="noreferrer">
                                                    <img src={r.reference_image} alt="Reference" className="shadow-sm border"
                                                        style={{ width: 50, height: 50, objectFit: 'cover', borderRadius: 8 }} />
                                                </a>
                                            ) : <span className="badge bg-light text-muted border">No Image</span>}
                                        </td>
                                        <td>
                                            <div><span className="badge bg-secondary mb-1">{r.size}</span> <span className="badge bg-dark">{r.format}</span></div>
                                            <button className="btn btn-sm btn-outline-dark mt-2 p-1 px-2" style={{ fontSize: '0.75rem' }}
                                                data-bs-toggle="modal" data-bs-target="#crDescModal" onClick={() => setDescReq(r)}>
                                                <i className="bi bi-card-text"></i> View Instructions
                                            </button>
                                        </td>
                                        <td>
                                            {!isArtist && <div className="fw-bold text-success fs-5">₹{r.estimated_price}</div>}
                                            <div className="small text-muted">Qty: {r.qty} Subjects</div>
                                        </td>

                                        {isArtist ? (
                                            <td>
                                                <div className="d-flex align-items-center">
                                                    <select className="form-select form-select-sm me-2" style={{ width: 140, fontWeight: 600 }}
                                                        value={editVal(r, 'artist_status')} onChange={(e) => setEdit(r._id, e.target.value)}>
                                                        {/* Old data may hold 'Pending' before assignment */}
                                                        {!ARTIST_STATUSES.includes(r.artist_status) && <option value={r.artist_status}>{r.artist_status}</option>}
                                                        {ARTIST_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                                                    </select>
                                                    <button className="btn btn-sm btn-dark fw-bold" disabled={busy === r._id}
                                                        onClick={() => save(r._id, 'artist-status', { artist_status: editVal(r, 'artist_status') }, 'Artist status updated.')}>
                                                        {busy === r._id ? spinner : 'Update'}
                                                    </button>
                                                </div>
                                            </td>
                                        ) : (
                                            <>
                                                <td>
                                                    <div className="form-check form-switch">
                                                        <input className="form-check-input" type="checkbox" role="switch" aria-label="Show in gallery"
                                                            checked={!!r.show_in_gallery} onChange={(e) => toggleGallery(r, e.target.checked)} />
                                                    </div>
                                                </td>
                                                <td>
                                                    {r.assigned_artist ? (
                                                        <>
                                                            <div className="fw-bold"><i className="bi bi-person-check-fill me-1"></i>{r.assigned_artist.name}</div>
                                                            <span className={`badge ${artistBadge(r.artist_status)} shadow-sm mt-1`}>{r.artist_status}</span>
                                                        </>
                                                    ) : (
                                                        <button className="btn btn-sm btn-outline-dark fw-bold" data-bs-toggle="modal" data-bs-target="#crAssignModal"
                                                            onClick={() => { setAssignReq(r); setArtistId(''); }}>
                                                            <i className="bi bi-person-plus-fill me-1"></i> Assign
                                                        </button>
                                                    )}
                                                </td>
                                                <td>
                                                    <select className="form-select form-select-sm" style={{ width: 130, fontWeight: 600 }}
                                                        value={editVal(r, 'status')} onChange={(e) => setEdit(r._id, e.target.value)}>
                                                        {!STATUSES.includes(r.status) && <option value={r.status}>{r.status}</option>}
                                                        {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                                                    </select>
                                                </td>
                                                <td>
                                                    <button className="btn btn-sm btn-dark w-100 fw-bold" disabled={busy === r._id}
                                                        onClick={() => save(r._id, 'status', { status: editVal(r, 'status') }, 'Status updated successfully.')}>
                                                        {busy === r._id ? spinner : 'Update'}
                                                    </button>
                                                </td>
                                            </>
                                        )}
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Description Modal */}
            <div className="modal fade" id="crDescModal" tabIndex="-1">
                <div className="modal-dialog modal-dialog-centered">
                    <div className="modal-content border-0 shadow-lg">
                        <div className="modal-header bg-light border-0">
                            <h5 className="modal-title fw-bold"><i className="bi bi-card-text me-2"></i>Instructions (REQ-{descReq && reqNo(descReq._id)})</h5>
                            <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                        </div>
                        {descReq && (
                            <div className="modal-body p-4">
                                <h6 className="fw-bold text-muted mb-2 text-uppercase" style={{ fontSize: '0.8rem' }}>Special Instructions</h6>
                                <p className="text-dark mb-4" style={{ fontFamily: "'Caveat', cursive", fontSize: '1.3rem', lineHeight: 1.4 }}>
                                    {descReq.description || 'No specific instructions provided.'}
                                </p>
                                <div className="row g-3 border-top pt-3">
                                    <div className="col-md-6">
                                        <h6 className="fw-bold text-muted mb-1 text-uppercase" style={{ fontSize: '0.8rem' }}>Shipping Address</h6>
                                        <div className="small fw-bold text-dark">{descReq.shipping_address || 'N/A'}</div>
                                        <div className="small text-muted">{descReq.shipping_city}, {descReq.shipping_state} {descReq.shipping_zip}</div>
                                        <div className="small text-muted mt-1"><i className="bi bi-telephone-fill me-1"></i>{descReq.phone_number || 'N/A'}</div>
                                    </div>
                                    <div className="col-md-6">
                                        <h6 className="fw-bold text-muted mb-1 text-uppercase" style={{ fontSize: '0.8rem' }}>Payment Info</h6>
                                        <div className="small mb-1">
                                            <span className="badge bg-light text-dark border"><i className="bi bi-credit-card me-1"></i>{descReq.payment_method || 'COD'}</span>
                                        </div>
                                        <div className="small">
                                            <span className={`badge ${descReq.payment_status === 'Completed' ? 'bg-success' : 'bg-warning text-dark'}`}>{descReq.payment_status || 'Pending'}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                        <div className="modal-footer border-0">
                            <button type="button" className="btn btn-dark" data-bs-dismiss="modal">Close</button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Assign Artist Modal (admin only) */}
            {!isArtist && (
                <div className="modal fade" id="crAssignModal" tabIndex="-1">
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content border-0 shadow-lg">
                            <div className="modal-header bg-dark text-white border-0">
                                <h5 className="modal-title fw-bold"><i className="bi bi-person-plus-fill me-2"></i>Assign Artist (REQ-{assignReq && reqNo(assignReq._id)})</h5>
                                <button type="button" className="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
                            </div>
                            <div className="modal-body p-4">
                                <label className="form-label fw-bold" htmlFor="crArtistSelect">Select Artist</label>
                                <select id="crArtistSelect" className="form-select" value={artistId} onChange={(e) => setArtistId(e.target.value)}>
                                    <option value="" disabled>Choose an active artist...</option>
                                    {artists.length === 0 && <option value="" disabled>No active artists found.</option>}
                                    {artists.map((a) => <option key={a._id} value={a._id}>{a.name}</option>)}
                                </select>
                            </div>
                            <div className="modal-footer border-0 bg-light">
                                <button type="button" className="btn btn-secondary" data-bs-dismiss="modal" ref={assignClose}>Cancel</button>
                                <button type="button" className="btn btn-dark fw-bold" disabled={busy === assignReq?._id} onClick={assign}>
                                    {busy === assignReq?._id ? spinner : 'Confirm Assignment'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default CustomRequests;
