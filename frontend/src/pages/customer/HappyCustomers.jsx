import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';
import './CustomerPages.css';

// Ported from Art/user/views/happyCustomers.ejs (modals/carousels use Bootstrap's global data-bs-* JS)
const titleCase = (str) => (str ? str.toLowerCase().split(' ').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') : 'Not Assigned');
const fmtDate = (d) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

const Stars = ({ rating }) => (
    <div className="star-rating" style={{ color: '#ffc107' }}>
        {[1, 2, 3, 4, 5].map((i) => (
            <i key={i} className={`bi bi-star-fill ${i <= (rating || 5) ? '' : 'text-secondary opacity-25'}`}></i>
        ))}
    </div>
);

const Pending = ({ className, style }) => (
    <div className={className} style={style}>
        <i className="bi bi-palette text-muted fs-1 mb-2"></i>
        <span className="small text-muted fw-semibold">Artwork Image Pending Upload by Admin</span>
    </div>
);

// Carousel for 2+ images, a single img for 1
const Images = ({ id, images, imgClass, imgStyle, alt, itemProps = {}, controlClass = '', iconClass = '', iconStyle }) => {
    if (images.length === 1) return <img src={images[0]} className={imgClass} style={imgStyle} alt={alt} />;
    return (
        <div id={id} className="carousel slide h-100">
            <div className="carousel-indicators">
                {images.map((_, idx) => (
                    <button key={idx} type="button" data-bs-target={`#${id}`} data-bs-slide-to={idx} className={idx === 0 ? 'active' : ''} aria-label={`Slide ${idx + 1}`}></button>
                ))}
            </div>
            <div className="carousel-inner h-100">
                {images.map((img, idx) => (
                    <div key={idx} className={`carousel-item h-100 ${idx === 0 ? 'active' : ''}`} {...itemProps}>
                        <img src={img} className={imgClass} style={imgStyle} alt={alt} />
                    </div>
                ))}
            </div>
            <button className={`carousel-control-prev ${controlClass}`} type="button" data-bs-target={`#${id}`} data-bs-slide="prev" aria-label="Previous">
                <span className={`carousel-control-prev-icon ${iconClass}`} style={iconStyle}></span>
            </button>
            <button className={`carousel-control-next ${controlClass}`} type="button" data-bs-target={`#${id}`} data-bs-slide="next" aria-label="Next">
                <span className={`carousel-control-next-icon ${iconClass}`} style={iconStyle}></span>
            </button>
        </div>
    );
};

const GalleryCard = ({ req }) => {
    const id = req._id;
    const customerName = titleCase(req.customer_name);
    const artistName = titleCase(req.artist_name);
    const images = req.gallery_images || [];
    const openArt = { 'data-bs-toggle': 'modal', 'data-bs-target': `#artModal${id}` };
    const bigImg = { maxHeight: '460px', background: '#fafafa' };

    return (
        <>
            <div className="col-md-6 col-lg-4">
                <div className="hc-card">
                    <div className="hc-image-wrapper">
                        <div className="hc-badge-overlay">
                            <span className="badge bg-dark rounded-pill px-3 py-2 shadow-sm">{req.size}</span>
                            <span className="badge rounded-pill px-3 py-2 shadow-sm text-white" style={{ backgroundColor: '#FC787D' }}>{req.format}</span>
                        </div>
                        {images.length > 0 ? (
                            images.length === 1
                                ? <div className="h-100" {...openArt}><img src={images[0]} className="hc-image" alt={`Artwork for ${customerName}`} /></div>
                                : <Images id={`carouselCard${id}`} images={images} imgClass="hc-image" alt={`Artwork for ${customerName}`}
                                    itemProps={openArt} controlClass="hc-carousel-control" iconStyle={{ width: '14px', height: '14px' }} />
                        ) : (
                            <div {...openArt}><Pending className="hc-image d-flex flex-column align-items-center justify-content-center bg-light text-center p-3" /></div>
                        )}
                    </div>
                    <div className="hc-card-body">
                        <h3 className="hc-customer-name" style={{ cursor: 'pointer' }} {...openArt}>{customerName}</h3>
                        <div className="small text-muted mb-2"><i className="bi bi-calendar3 me-1"></i> {fmtDate(req.createdAt)}</div>
                        <div className="fw-bold mb-2" style={{ color: '#4f46e5', fontSize: '0.95rem' }}>
                            <i className="bi bi-palette-fill me-1"></i> By - {artistName}
                        </div>
                        <div className="mb-3"><Stars rating={req.rating} /></div>
                        <div className="d-flex gap-2 mt-auto">
                            <button type="button" className="btn btn-outline-secondary rounded-pill w-50 fw-bold py-2 px-2 text-nowrap" style={{ fontSize: '0.78rem' }}
                                data-bs-toggle="modal" data-bs-target={`#refModal${id}`}>
                                <i className="bi bi-file-image me-1"></i> Reference
                            </button>
                            <button type="button" className="btn btn-dark rounded-pill w-50 fw-bold py-2 px-2 text-nowrap" style={{ fontSize: '0.78rem' }} {...openArt}>
                                <i className="bi bi-eye-fill me-1"></i> View Details
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Reference Image Modal */}
            <div className="modal fade hc-modal" id={`refModal${id}`} tabIndex="-1" aria-hidden="true">
                <div className="modal-dialog modal-dialog-centered modal-lg">
                    <div className="modal-content border-0 shadow-lg rounded-4 overflow-hidden bg-white">
                        <div className="modal-header border-0 bg-dark text-white p-3 p-md-4">
                            <h5 className="modal-title fw-bold mb-0"><i className="bi bi-file-image me-2 text-warning"></i>Customer Reference Image</h5>
                            <button type="button" className="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
                        </div>
                        <div className="modal-body p-4 p-md-5 text-center">
                            <div className="rounded-4 overflow-hidden shadow-sm border bg-light mb-3">
                                {req.reference_image ? (
                                    <img src={req.reference_image} className="w-100 object-fit-contain" style={{ maxHeight: '520px', background: '#fafafa' }} alt="Customer Reference" />
                                ) : (
                                    <div className="p-5 text-muted"><i className="bi bi-image fs-1 d-block mb-2"></i>No reference image provided by customer.</div>
                                )}
                            </div>
                            <p className="fs-6 text-muted mb-0 fw-semibold"><i className="bi bi-info-circle me-1 text-primary"></i> This is the Image provided by the Customer.</p>
                        </div>
                        <div className="modal-footer border-0 bg-light p-3 justify-content-center">
                            <button type="button" className="btn btn-dark rounded-pill px-4" data-bs-dismiss="modal">Close</button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Artwork Detail Modal */}
            <div className="modal fade hc-modal" id={`artModal${id}`} tabIndex="-1" aria-hidden="true">
                <div className="modal-dialog modal-dialog-centered modal-xl">
                    <div className="modal-content border-0 shadow-lg rounded-4 overflow-hidden bg-white">
                        <div className="modal-header border-0 bg-dark text-white p-3 p-md-4 d-flex align-items-center justify-content-between">
                            <h5 className="modal-title fw-bold mb-0"><i className="bi bi-stars text-warning me-2"></i>Custom Artwork Details</h5>
                            <div className="d-flex align-items-center gap-2">
                                <button type="button" className="btn btn-sm btn-outline-light rounded-pill px-3" data-bs-dismiss="modal" data-bs-toggle="modal" data-bs-target={`#refModal${id}`}>
                                    <i className="bi bi-file-image me-1"></i> View Reference Image
                                </button>
                                <button type="button" className="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
                            </div>
                        </div>
                        <div className="modal-body p-4 p-md-5" style={{ maxHeight: '78vh', overflowY: 'auto' }}>
                            <div className="rounded-4 overflow-hidden shadow-sm border bg-light mb-4 position-relative mx-auto" style={{ maxWidth: '850px' }}>
                                {images.length > 0 ? (
                                    <Images id={`carouselModal${id}`} images={images} imgClass="w-100 object-fit-contain" imgStyle={bigImg}
                                        alt="Custom Art" iconClass="bg-dark rounded-circle p-2" />
                                ) : (
                                    <Pending className="d-flex flex-column align-items-center justify-content-center p-5 text-muted" style={{ minHeight: '250px' }} />
                                )}
                            </div>
                            <div className="mx-auto text-start" style={{ maxWidth: '850px' }}>
                                <h3 className="fw-bold text-dark mb-1">{customerName}</h3>
                                <div className="small text-muted mb-2"><i className="bi bi-calendar3 me-1"></i> Date: {fmtDate(req.createdAt)}</div>
                                <div className="fw-bold fs-6 mb-3" style={{ color: '#4f46e5' }}><i className="bi bi-palette-fill me-1"></i> By - {artistName}</div>
                                <div className="d-flex flex-wrap gap-2 mb-4">
                                    <span className="badge bg-secondary rounded-pill px-3 py-2 fs-6">{req.size} Size</span>
                                    <span className="badge rounded-pill px-3 py-2 text-white fs-6" style={{ backgroundColor: '#FC787D' }}>{req.format}</span>
                                    <span className="badge bg-light text-dark border rounded-pill px-3 py-2 fs-6">{req.qty} Subjects</span>
                                </div>
                                <div className="d-flex align-items-center justify-content-between p-3 p-md-4 rounded-4 mb-4" style={{ background: 'rgba(252, 120, 125, 0.08)', border: '1px dashed #FC787D' }}>
                                    <span className="fw-bold text-dark fs-5">Sold in -</span>
                                    <span className="fs-3 fw-bold text-dark">₹{Number(req.estimated_price).toLocaleString('en-IN')}</span>
                                </div>
                                <div className="p-3 p-md-4 bg-light rounded-4 mb-3 border">
                                    <div className="d-flex align-items-center mb-2">
                                        <span className="fw-bold text-dark me-2">Feedback:</span>
                                        <Stars rating={req.rating} />
                                    </div>
                                    <div className="fst-italic text-dark fs-6" style={{ fontFamily: "'Inter', sans-serif" }}>
                                        &quot;{req.customer_review || 'Absolutely stunning custom portrait artwork!'}&quot;
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="modal-footer border-0 bg-light p-3">
                            <button type="button" className="btn btn-dark rounded-pill px-4" data-bs-dismiss="modal">Close</button>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
};

const HappyCustomers = () => {
    const [customers, setCustomers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        axiosClient.get('/happy-customers')
            .then((res) => setCustomers(res.data.customers || []))
            .catch(() => setError('Could not load the gallery. Please try again.'))
            .finally(() => setLoading(false));
    }, []);

    return (
        <>
            <section className="hero-section text-center">
                <div className="container">
                    <h1 className="hero-title text-dark mb-3" style={{ fontSize: '72px' }}>
                        Stories of <span style={{ color: '#FC787D' }}>Joy &amp; Art</span>
                    </h1>
                    <p className="fs-5 text-secondary" style={{ fontFamily: "'Inter', sans-serif" }}>Explore bespoke masterpieces brought to life for our cherished happy customers.</p>
                </div>
                <div className="hero-curve"></div>
            </section>

            <section className="hc-gallery">
                <div className="container">
                    <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 pb-2 border-bottom">
                        <div>
                            <h3 className="fw-bold text-dark mb-1">Happy Customer Gallery</h3>
                            <p className="text-muted small mb-0">Browse custom artworks created by our artists</p>
                        </div>
                        <Link to="/custom-art" className="btn btn-dark rounded-pill px-4 py-2 fw-bold shadow-sm mt-2 mt-md-0" style={{ backgroundColor: '#111827' }}>
                            <i className="bi bi-palette-fill me-2" style={{ color: '#FC787D' }}></i> Order Your Custom Art
                        </Link>
                    </div>

                    {loading ? (
                        <div className="text-center py-5"><div className="spinner-border text-dark" role="status"><span className="visually-hidden">Loading...</span></div></div>
                    ) : error ? (
                        <p className="text-center text-danger py-5">{error}</p>
                    ) : customers.length > 0 ? (
                        <div className="row g-4">
                            {customers.map((req) => <GalleryCard key={req._id} req={req} />)}
                        </div>
                    ) : (
                        <div className="hc-empty">
                            <i className="bi bi-stars hc-empty-icon"></i>
                            <h3 className="fw-bold text-dark mb-3">No Artworks Featured Yet</h3>
                            <p className="text-secondary mb-4">Our gallery is currently being curated. Check back soon for beautiful custom art pieces from our customers!</p>
                            <Link to="/custom-art" className="btn btn-dark rounded-pill px-4 py-2">Order Custom Art</Link>
                        </div>
                    )}
                </div>
            </section>
        </>
    );
};

export default HappyCustomers;
