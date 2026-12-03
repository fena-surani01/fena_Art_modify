import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosClient from '../api/axiosClient';

// Ported from the "Voices of Our Arts !!" section of Art/user/views/home.ejs + public/js/home.js
const Stars = ({ value, size }) => [1, 2, 3, 4, 5].map((i) => (
    <i key={i} className={`bi bi-star-fill ${i <= value ? 'text-warning' : 'text-muted opacity-25'}`} style={size ? { fontSize: size } : undefined}></i>
));

const ReviewsSection = () => {
    const [reviews, setReviews] = useState([]);

    useEffect(() => {
        axiosClient.get('/reviews/approved')
            .then(({ data }) => {
                if (!data.success) return;
                const arr = [...data.reviews];
                for (let i = arr.length - 1; i > 0; i--) { // shuffle on every load
                    const j = Math.floor(Math.random() * (i + 1));
                    [arr[i], arr[j]] = [arr[j], arr[i]];
                }
                setReviews(arr);
            })
            .catch(console.error);
    }, []);

    if (!reviews.length) return null;

    return (
        <section className="container py-5 border-top">
            <div className="text-center mb-5">
                <h2 className="section-title"><span className="section-highlight">Voices</span> of Our Arts !!</h2>
            </div>
            <div className="row g-4 justify-content-center">
                {reviews.map((art) => (
                    <div key={art.art_id} className="col-md-6 col-lg-6">
                        <div className="card shadow-sm rounded-4 p-4 h-100"
                            style={{ background: '#ffffff', border: 'none', borderTop: '5px solid #DDCEF5', minHeight: '290px' }}>
                            <div className="d-flex align-items-center mb-3">
                                <Link to={`/art/${art.art_id}`} className="me-3 flex-shrink-0 text-decoration-none">
                                    <img src={art.art_image || '/images/default-art.svg'} alt={art.art_title} className="rounded-3 shadow-sm"
                                        style={{ width: '80px', height: '80px', objectFit: 'cover' }} />
                                </Link>
                                <div className="flex-grow-1">
                                    <h5 className="fw-bold mb-1">
                                        <Link to={`/art/${art.art_id}`} className="text-dark text-decoration-none">{art.art_title}</Link>
                                    </h5>
                                    <Link to={`/art/${art.art_id}`} className="btn btn-sm btn-outline-dark rounded-pill px-3 py-1 mt-1" style={{ fontSize: '0.8rem' }}>
                                        <i className="bi bi-eye me-1"></i> View Details
                                    </Link>
                                </div>
                            </div>

                            <div className="d-flex align-items-center gap-2 mb-3 pb-2 border-bottom">
                                <div className="text-warning fs-5"><Stars value={Math.round(Number(art.avg_rating))} /></div>
                                <span className="fw-bold text-dark fs-6">{art.avg_rating} / 5</span>
                                <span className="text-muted small">({art.review_count} {art.review_count === 1 ? 'Review' : 'Reviews'})</span>
                            </div>

                            <div className="flex-grow-1 pe-1" style={{ maxHeight: '180px', overflowY: 'auto' }}>
                                {art.comments.map((c, idx) => (
                                    <div key={idx} className="p-3 mb-2 rounded-3 bg-light border">
                                        <div className="d-flex justify-content-between align-items-center mb-1">
                                            <span className="fw-bold text-dark small"><i className="bi bi-person-circle me-1 text-secondary"></i>{c.customer_name}</span>
                                            <div><Stars value={c.rating} size="0.8rem" /></div>
                                        </div>
                                        <p className="text-secondary mb-0 small fst-italic" style={{ fontFamily: "'Inter', sans-serif" }}>"{c.comment}"</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
};

export default ReviewsSection;
