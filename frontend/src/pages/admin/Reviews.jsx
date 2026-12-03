import React, { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';

// Ported from Art/admin/views/reviews.ejs
const shortId = (id) => String(id).slice(-6).toUpperCase();
const fmtDate = (d) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

const Reviews = () => {
    const [reviews, setReviews] = useState(null);
    const [error, setError] = useState('');
    const [msg, setMsg] = useState(null);

    useEffect(() => {
        axiosClient.get('/admin/reviews')
            .then((res) => setReviews(res.data.reviews))
            .catch(() => setError('Error loading reviews'));
    }, []);

    const toggleApprove = async (review, is_approved) => {
        try {
            await axiosClient.put(`/admin/reviews/${review._id}/approve`, { is_approved });
            setReviews((list) => list.map((r) => (r._id === review._id ? { ...r, is_approved } : r)));
            setMsg({ type: 'success', text: 'Review status updated' });
        } catch {
            setMsg({ type: 'danger', text: 'Failed to update status' }); // switch stays at the old value
        }
    };

    return (
        <>
            <div className="module-title">
                <h2 className="module-heading">Manage Reviews</h2>
            </div>

            {msg && (
                <div className={`alert alert-${msg.type} alert-dismissible py-2`}>
                    {msg.text}
                    <button type="button" className="btn-close" onClick={() => setMsg(null)} aria-label="Close"></button>
                </div>
            )}

            <div className="table-card">
                <div className="table-header">
                    <h5>All Customer Reviews</h5>
                </div>
                <div className="table-responsive">
                    <table className="table admin-table align-middle">
                        <thead>
                            <tr>
                                <th>Art</th>
                                <th>Customer</th>
                                <th>Rating</th>
                                <th>Comment</th>
                                <th>Date</th>
                                <th>Approved</th>
                            </tr>
                        </thead>
                        <tbody>
                            {error ? (
                                <tr><td colSpan="6" className="text-center py-4 text-danger">{error}</td></tr>
                            ) : !reviews ? (
                                <tr><td colSpan="6" className="text-center py-4"><div className="spinner-border spinner-border-sm text-dark"></div></td></tr>
                            ) : reviews.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="text-center py-5 text-muted">
                                        <i className="bi bi-chat-left-dots" style={{ fontSize: '2rem' }}></i>
                                        <div className="mt-2">No reviews found.</div>
                                    </td>
                                </tr>
                            ) : reviews.map((review) => {
                                const title = review.art?.title || (review.custom_request ? 'Custom Art' : 'Deleted art');
                                return (
                                    <tr key={review._id}>
                                        <td>
                                            <div className="d-flex align-items-center">
                                                {review.art_image
                                                    ? <img src={review.art_image} alt={title} className="me-3 shadow-sm" style={{ width: 45, height: 45, objectFit: 'cover', borderRadius: 8 }} />
                                                    : <i className="bi bi-image me-3 fs-3 text-muted"></i>}
                                                <div>
                                                    <div className="fw-bold">{title}</div>
                                                    {review.order && <div className="small text-muted">Order #ORD-{shortId(review.order)}</div>}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="fw-bold">{review.user?.name || 'Deleted user'}</td>
                                        <td>
                                            <span className="text-nowrap" aria-label={`${review.rating} out of 5`}>
                                                {[1, 2, 3, 4, 5].map((i) => (
                                                    <i key={i} className="bi bi-star-fill" style={{ color: i > review.rating ? '#e4e5e9' : '#ffc107', fontSize: '1.1rem' }}></i>
                                                ))}
                                            </span>
                                        </td>
                                        <td>
                                            {review.comment
                                                ? <span className="fst-italic text-secondary small">"{review.comment}"</span>
                                                : <span className="text-muted small">-</span>}
                                        </td>
                                        <td><div className="small text-muted"><i className="bi bi-calendar3 me-1"></i>{fmtDate(review.createdAt)}</div></td>
                                        <td>
                                            <div className="form-check form-switch">
                                                <input
                                                    className="form-check-input"
                                                    type="checkbox"
                                                    role="switch"
                                                    aria-label="Approved"
                                                    checked={review.is_approved}
                                                    onChange={(e) => toggleApprove(review, e.target.checked)}
                                                />
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        </>
    );
};

export default Reviews;
