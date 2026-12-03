import React, { useCallback, useEffect, useRef, useState } from 'react';
import axiosClient from '../api/axiosClient';
import './ReviewPrompt.css';
import { useDialog } from '../components/DialogProvider';

// Ported from Art/user/views/partials/footer.ejs (review modal + polling).
// Other pages open it with: window.dispatchEvent(new CustomEvent('open-review', { detail: item }))
// After the last review is submitted it fires 'review-submitted' on window.
const POLL_MS = 15000;
const SNOOZE_MS = 2 * 60 * 1000;

const ReviewPrompt = () => {
    const dialog = useDialog();
    const [queue, setQueue] = useState([]);
    const [open, setOpen] = useState(false);
    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const snoozedUntil = useRef(0);
    const openRef = useRef(false);

    const show = useCallback((items) => {
        setQueue(items);
        setRating(0);
        setComment('');
        setOpen(true);
        openRef.current = true;
    }, []);

    const checkPending = useCallback(async () => {
        if (Date.now() < snoozedUntil.current || openRef.current) return;
        try {
            const { data } = await axiosClient.get('/reviews/pending');
            if (data.success && data.items?.length && !openRef.current) show(data.items);
        } catch (err) {
            console.error(err);
        }
    }, [show]);

    useEffect(() => {
        const first = setTimeout(checkPending, 2000);
        const timer = setInterval(checkPending, POLL_MS);
        const onOpen = (e) => show([e.detail]);
        window.addEventListener('open-review', onOpen);
        return () => {
            clearTimeout(first);
            clearInterval(timer);
            window.removeEventListener('open-review', onOpen);
        };
    }, [checkPending, show]);

    const close = () => {
        setOpen(false);
        openRef.current = false;
    };

    const delayReview = () => {
        snoozedUntil.current = Date.now() + SNOOZE_MS;
        close();
    };

    const submitReview = async () => {
        if (!rating) return dialog.alert({ title: 'Rating needed', message: 'Please select a star rating!', variant: 'warning' });
        const item = queue[0];
        setSubmitting(true);
        try {
            const { data } = await axiosClient.post('/reviews', {
                order_id: item.order_id || null,
                art_id: item.art_id || null,
                custom_request_id: item.custom_request_id || null,
                rating,
                comment
            });
            if (!data.success) return dialog.alert({ title: 'Error', message: data.message || 'Error submitting review', variant: 'danger' });
            const rest = queue.slice(1);
            close();
            if (rest.length) {
                setTimeout(() => show(rest), 500);
            } else {
                dialog.alert({ title: 'Thank you!', message: 'Thank you for your review!', variant: 'success', icon: 'bi-star-fill' });
                window.dispatchEvent(new Event('review-submitted'));
            }
        } catch (err) {
            dialog.alert({ title: 'Error', message: err.response?.data?.message || 'Something went wrong.', variant: 'danger' });
        } finally {
            setSubmitting(false);
        }
    };

    if (!open || !queue.length) return null;
    const item = queue[0];

    // Old modal had data-bs-backdrop="false": no backdrop
    return (
        <div className="modal d-block" tabIndex="-1" role="dialog" aria-modal="true" aria-labelledby="reviewModalLabel" style={{ zIndex: 1055 }}>
            <div className="modal-dialog modal-dialog-centered">
                <div className="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
                    <div className="modal-header bg-dark text-white border-0 py-3">
                        <h5 className="modal-title fw-bold" id="reviewModalLabel">
                            <i className="bi bi-star-fill text-warning me-2"></i> How was your art?
                        </h5>
                        <button type="button" className="btn-close btn-close-white" aria-label="Close" onClick={delayReview}></button>
                    </div>
                    <div className="modal-body p-4 text-center">
                        <img src={item.image_path || '/images/default-art.svg'} alt="Art" className="rounded-3 shadow-sm mb-3"
                            style={{ width: '120px', height: '120px', objectFit: 'cover' }} />
                        <h5 className="fw-bold mb-1">{item.title || 'Artwork'}</h5>
                        <p className="text-muted small mb-4">Delivered from Fenaria</p>

                        <h6 className="mb-3">Rate your experience</h6>
                        {/* row-reverse so the CSS ~ selector lights up lower stars */}
                        <div className="star-rating mb-4 d-flex justify-content-center flex-row-reverse">
                            {[5, 4, 3, 2, 1].map((n) => (
                                <React.Fragment key={n}>
                                    <input type="radio" id={`star${n}`} name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} />
                                    <label htmlFor={`star${n}`} title={`${n} star${n > 1 ? 's' : ''}`}><i className="bi bi-star-fill"></i></label>
                                </React.Fragment>
                            ))}
                        </div>

                        <div className="form-group text-start">
                            <label htmlFor="reviewComment" className="fw-semibold small text-muted mb-2">Leave a comment (Optional)</label>
                            <textarea id="reviewComment" className="form-control rounded-3 bg-light border-0 p-3" rows="3"
                                placeholder="Tell us what you loved about this piece..." value={comment} onChange={(e) => setComment(e.target.value)} />
                        </div>
                    </div>
                    <div className="modal-footer border-0 p-4 pt-0">
                        <button type="button" className="btn btn-light rounded-pill px-4" onClick={delayReview}>Review Later</button>
                        <button type="button" className="btn btn-dark rounded-pill px-4 flex-grow-1 shadow" onClick={submitReview} disabled={submitting}>
                            {submitting ? <><span className="spinner-border spinner-border-sm me-2"></span>Submitting...</> : 'Submit Review'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ReviewPrompt;
