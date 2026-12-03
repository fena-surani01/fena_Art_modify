import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import askLogin from '../../utils/askLogin';
import { ShopToast } from './Cart';

// Ported from Art/user/views/artDetails.ejs + public/js/artDetails.js
const ArtDetails = () => {
    const { user } = useAuth();
    const { id } = useParams();
    const navigate = useNavigate();
    const [art, setArt] = useState(null);
    const [reviews, setReviews] = useState([]);
    const [inCart, setInCart] = useState(false);
    const [error, setError] = useState('');
    const [toast, setToast] = useState(null);
    const closeToast = useCallback(() => setToast(null), []);

    useEffect(() => {
        Promise.all([axiosClient.get(`/arts/${id}`), user ? axiosClient.get('/cart/items').catch(() => null) : null])
            .then(([artRes, cartRes]) => {
                setArt(artRes.data.art);
                setReviews(artRes.data.reviews || []);
                setInCart((cartRes?.data.artIds || []).includes(id));
            })
            .catch((err) => setError(err.response?.status === 404 ? 'Artwork not found' : 'Could not load artwork. Please try again.'));
    }, [id, user]);

    const addToCart = async () => {
        if (!user) return askLogin('Please login to add this artwork to your bag.');
        try {
            const res = await axiosClient.post('/cart', { artId: id });
            setToast({ message: res.data.message, type: 'success' });
            setInCart(true);
            window.dispatchEvent(new Event('cart:changed'));
        } catch (err) {
            if (err.response?.status === 401) return askLogin('Your session expired. Please login again to add items to your bag.');
            setToast({ message: err.response?.data?.message || 'Failed to add item to basket', type: 'danger' });
        }
    };

    if (error) return <p className="container text-center text-danger py-5">{error}</p>;
    if (!art) {
        return (
            <div className="container text-center py-5">
                <div className="spinner-border text-dark" role="status"><span className="visually-hidden">Loading...</span></div>
            </div>
        );
    }

    return (
        <section className="container py-5 mt-4">
            <div className="row">
                {/* Left Column: Image Slider */}
                <div className="col-md-6 mb-4">
                    <div id="artCarousel" className="carousel slide shadow-sm rounded">
                        <div className="carousel-indicators">
                            {art.images.map((_, index) => (
                                <button key={index} type="button" data-bs-target="#artCarousel" data-bs-slide-to={index}
                                    className={index === 0 ? 'active' : ''} aria-label={`Slide ${index + 1}`} />
                            ))}
                        </div>
                        <div className="carousel-inner rounded" style={{ borderRadius: '12px' }}>
                            {art.images.map((img, index) => (
                                <div key={index} className={`carousel-item ${index === 0 ? 'active' : ''}`}>
                                    <img src={img} className="d-block w-100 art-details-img" alt={art.title} />
                                </div>
                            ))}
                        </div>
                        {art.images.length > 1 && (
                            <>
                                <button className="carousel-control-prev" type="button" data-bs-target="#artCarousel" data-bs-slide="prev">
                                    <span className="carousel-control-prev-icon" aria-hidden="true"></span>
                                    <span className="visually-hidden">Previous</span>
                                </button>
                                <button className="carousel-control-next" type="button" data-bs-target="#artCarousel" data-bs-slide="next">
                                    <span className="carousel-control-next-icon" aria-hidden="true"></span>
                                    <span className="visually-hidden">Next</span>
                                </button>
                            </>
                        )}
                    </div>
                </div>

                {/* Right Column: Details */}
                <div className="col-md-6 px-lg-5">
                    <nav aria-label="breadcrumb">
                        <ol className="breadcrumb">
                            <li className="breadcrumb-item"><Link to="/" className="text-decoration-none text-muted">Home</Link></li>
                            <li className="breadcrumb-item active" aria-current="page">{art.category}</li>
                        </ol>
                    </nav>

                    <h1 className="display-5 fw-bold mb-2" style={{ fontFamily: "'Inter', sans-serif" }}>{art.title}</h1>
                    <p className="text-muted fs-5 mb-4">By <span className="fw-semibold text-dark">{art.artist_name}</span></p>

                    <div className="d-flex align-items-center mb-4">
                        <h2 className="fw-bold mb-0 me-4" style={{ color: '#2c3e50' }}>₹{art.price}</h2>
                        <div className="text-warning fs-5">
                            <i className="bi bi-star-fill"></i> {art.rating}
                            <span className="text-muted fs-6 ms-2">({art.total_reviews} reviews)</span>
                        </div>
                    </div>

                    <div className="mb-4">
                        {art.category && <span className="art-meta-badge"><i className="bi bi-tag me-1"></i>{art.category}</span>}
                        {art.art_type && <span className="art-meta-badge"><i className="bi bi-palette me-1"></i>{art.art_type}</span>}
                        {art.art_size && <span className="art-meta-badge"><i className="bi bi-arrows-fullscreen me-1"></i>{art.art_size}</span>}
                    </div>

                    <div className="mb-5">
                        <h5 className="fw-bold mb-3">Description</h5>
                        <p className="text-secondary lh-lg">{art.description}</p>
                    </div>

                    {art.stock <= 0 ? (
                        <button className="btn btn-secondary w-100 py-3 fs-5 mt-3 fw-semibold shadow-sm" disabled>
                            <i className="bi bi-slash-circle me-2"></i> Out of Stock
                        </button>
                    ) : inCart ? (
                        <button className="btn btn-success w-100 py-3 fs-5 mt-3 fw-semibold shadow-sm" onClick={() => navigate('/cart')}>
                            <i className="bi bi-bag-check-fill me-2"></i> Go to Bag
                        </button>
                    ) : (
                        <button className="btn art-btn w-100 py-3 fs-5 mt-3 fw-semibold shadow-sm" onClick={addToCart}>
                            <i className="bi bi-cart-plus me-2"></i> Add To Basket
                        </button>
                    )}
                </div>
            </div>

            {/* Full Width Customer Reviews Section */}
            <div className="row mt-5 pt-4 border-top">
                <div className="col-12">
                    <h2 className="section-title fs-1 mb-4 text-center">
                        <span className="section-highlight">Customer</span> Reviews
                    </h2>
                    {reviews.length > 0 ? (
                        <div className="row g-4 justify-content-center">
                            {reviews.map((review) => (
                                <div className="col-md-6" key={review._id}>
                                    <div className="p-4 rounded-4 bg-white shadow-sm h-100 review-card">
                                        <div className="d-flex align-items-center mb-3">
                                            <div className="bg-dark text-white rounded-circle d-flex align-items-center justify-content-center me-3 review-avatar">
                                                {review.customer_name.charAt(0).toUpperCase()}
                                            </div>
                                            <div>
                                                <div className="fw-bold fs-6">{review.customer_name}</div>
                                                <div className="text-warning small">
                                                    {[1, 2, 3, 4, 5].map((i) => (
                                                        <i key={i} className={`bi bi-star-fill ${i <= review.rating ? '' : 'text-muted opacity-25'}`}></i>
                                                    ))}
                                                    <span className="text-muted ms-2 fst-italic small">
                                                        {new Date(review.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                        {review.comment && <p className="text-dark mb-0 ps-2 review-comment">"{review.comment}"</p>}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="p-5 rounded-4 bg-light text-center border">
                            <i className="bi bi-star text-muted fs-1 mb-2"></i>
                            <p className="text-muted mb-0 fs-5">No reviews yet. Buy this masterpiece to be the first to review!</p>
                        </div>
                    )}
                </div>
            </div>

            <ShopToast toast={toast} onClose={closeToast} />
        </section>
    );
};

export default ArtDetails;
