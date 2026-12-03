import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import askLogin from '../../utils/askLogin';
import { ShopToast } from './Cart';
import ReviewsSection from '../../components/ReviewsSection';

// Ported from Art/user/views/home.ejs + public/js/home.js
const shuffle = (list) => {
    const arr = [...list];
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
};

const ArtCard = ({ art, inCart, onAdd }) => {
    const navigate = useNavigate();
    const soldOut = art.stock <= 0;
    const carouselId = `carousel-${art._id}`;

    return (
        <div className="col-xl-3 col-lg-3 col-md-6 mb-4">
            <div
                className="art-card position-relative overflow-hidden"
                style={soldOut
                    ? { borderTop: '4px solid #dc3545', filter: 'grayscale(0.3)', opacity: 0.9 }
                    : { borderTop: '4px solid #000000' }}
            >
                {soldOut && (
                    <div className="position-absolute top-0 end-0 bg-danger text-white px-3 py-1 fw-bold shadow-sm"
                        style={{ zIndex: 10, borderBottomLeftRadius: '8px', fontSize: '0.85rem', letterSpacing: '1px', textTransform: 'uppercase' }}>
                        Sold Out !
                    </div>
                )}

                <div className="art-image-wrapper position-relative" style={{ background: '#f8f9fa', minHeight: '250px' }}>
                    <div id={carouselId} className="carousel slide">
                        <div className="carousel-indicators">
                            {art.images.map((_, index) => (
                                <button key={index} type="button" data-bs-target={`#${carouselId}`} data-bs-slide-to={index}
                                    className={index === 0 ? 'active' : ''} aria-label={`Slide ${index + 1}`} />
                            ))}
                        </div>

                        <div className="carousel-inner">
                            {art.images.map((img, index) => (
                                <div key={index} className={`carousel-item ${index === 0 ? 'active' : ''}`}>
                                    <Link to={`/art/${art._id}`}>
                                        <img src={img} className="d-block w-100 art-image" alt={art.title} />
                                    </Link>
                                </div>
                            ))}
                        </div>

                        <button className="carousel-btn prev-btn" type="button" data-bs-target={`#${carouselId}`} data-bs-slide="prev" aria-label="Previous">❮</button>
                        <button className="carousel-btn next-btn" type="button" data-bs-target={`#${carouselId}`} data-bs-slide="next" aria-label="Next">❯</button>
                    </div>
                </div>

                <div className="art-info p-3">
                    <span className="badge bg-dark rounded-pill px-3 py-1 mb-2 d-inline-block"
                        style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                        {art.category}
                    </span>

                    <h5 className="art-title fw-bold mb-1">
                        <Link to={`/art/${art._id}`} className="text-decoration-none text-dark">{art.title}</Link>
                    </h5>

                    <p className="art-artist text-muted small mb-2">
                        By <span className="fw-semibold text-dark">{art.artist_name}</span>
                    </p>

                    <p className="art-description text-secondary small mb-3"
                        style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', lineHeight: 1.4, height: '2.8em' }}>
                        {art.description || 'Authentic handcrafted masterpiece.'}
                    </p>

                    <div className="d-flex justify-content-between align-items-center">
                        <span className="art-price">₹{art.price}</span>
                        <span className="art-rating" style={{ fontSize: '0.95rem' }}>
                            ⭐ {art.rating}
                            <span className="text-muted ms-1" style={{ fontSize: '0.8rem' }}>
                                ({art.total_reviews} {art.total_reviews === 1 ? 'Review' : 'Reviews'})
                            </span>
                        </span>
                    </div>

                    {soldOut ? (
                        <button className="btn btn-outline-danger w-100 mt-3 fw-bold" style={{ borderWidth: '2px' }} disabled>
                            Out of Stock
                        </button>
                    ) : inCart ? (
                        <button className="btn btn-success w-100 mt-3" onClick={() => navigate('/cart')}>Go to Bag</button>
                    ) : (
                        <button className="btn art-btn w-100 mt-3" onClick={() => onAdd(art._id)}>Add To Basket</button>
                    )}
                </div>
            </div>
        </div>
    );
};

const Home = () => {
    const [arts, setArts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [cartIds, setCartIds] = useState([]);
    const [toast, setToast] = useState(null);
    const closeToast = useCallback(() => setToast(null), []);
    const { user } = useAuth();

    useEffect(() => {
        axiosClient.get('/arts')
            .then((res) => setArts(shuffle(res.data.arts || [])))
            .catch(() => setError('Could not load artworks. Please try again.'))
            .finally(() => setLoading(false));
    }, []);

    // "Go to Bag" state only exists for signed-in customers
    useEffect(() => {
        if (!user) return;
        axiosClient.get('/cart/items')
            .then((res) => setCartIds(res.data.artIds || []))
            .catch(() => {});
    }, [user]);

    const addToCart = async (artId) => {
        if (!user) return askLogin('Please login to add this artwork to your bag.');
        try {
            const res = await axiosClient.post('/cart', { artId });
            setToast({ message: res.data.message, type: 'success' });
            setCartIds((ids) => [...ids, artId]);
            window.dispatchEvent(new Event('cart:changed'));
        } catch (err) {
            if (err.response?.status === 401) return askLogin('Your session expired. Please login again to add items to your bag.');
            setToast({ message: err.response?.data?.message || 'Failed to add item to basket', type: 'danger' });
        }
    };

    return (
        <>
            <section className="hero-section">
                <div className="container text-center">
                    <h1 className="hero-title">
                        Discover art that speaks <span className="brush-highlight">without words!</span>
                    </h1>
                    <h2 className="hero-subtitle">Authentic, meaningful, unforgettable !!</h2>
                </div>
                <div className="hero-curve"></div>
            </section>

            <section className="container-fluid px-4 px-lg-5 py-5" style={{ maxWidth: '1750px' }}>
                <div className="text-center mb-5">
                    <h2 className="section-title">
                        <span className="section-highlight">Explore</span> our masterpieces
                    </h2>
                </div>

                <div className="row">
                    {loading ? (
                        <div className="col-12 text-center py-5 my-5">
                            <div className="spinner-border text-dark mb-3" style={{ width: '3.5rem', height: '3.5rem', borderWidth: '0.25em' }} role="status">
                                <span className="visually-hidden">Loading...</span>
                            </div>
                            <h5 className="fw-bold text-dark mb-1" style={{ letterSpacing: '0.5px' }}>Curating Masterpieces...</h5>
                            <p className="text-muted small">Please wait while we prepare authentic artworks for you</p>
                        </div>
                    ) : error ? (
                        <p className="col-12 text-center text-danger py-5">{error}</p>
                    ) : arts.length === 0 ? (
                        <p className="col-12 text-center text-muted py-5">No artworks yet.</p>
                    ) : (
                        arts.map((art) => <ArtCard key={art._id} art={art} inCart={cartIds.includes(art._id)} onAdd={addToCart} />)
                    )}
                </div>
            </section>

            <ReviewsSection />

            <ShopToast toast={toast} onClose={closeToast} />
        </>
    );
};

export default Home;
