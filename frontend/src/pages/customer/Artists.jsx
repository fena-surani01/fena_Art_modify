import React, { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import './CustomerPages.css';

// Ported from Art/user/views/artists.ejs
const COLORS = { Male: ['1E3A8A', 'DBEAFE'], Female: ['9D174D', 'FCE7F3'] };

const ArtistCard = ({ artist }) => {
    const [dark, light] = COLORS[artist.gender] || ['374151', 'F3F4F6'];
    const avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(artist.name)}&background=${light}&color=${dark}&size=128&rounded=true&bold=true&length=1`;

    return (
        <div className="col-md-6 col-lg-4">
            <div className="card border-0 h-100 ar-card shadow-sm">
                <div className="ar-cover" style={{ background: `linear-gradient(135deg, #${dark} 0%, #${light} 100%)` }}>
                    <div className="ar-avatar">
                        <img src={avatarUrl} alt={artist.name} className="rounded-circle shadow" />
                    </div>
                </div>
                <div className="card-body text-center" style={{ padding: '60px 30px 30px 30px' }}>
                    <h4 className="fw-bold mb-1" style={{ color: '#2C3E50', fontFamily: "'Playfair Display', serif" }}>{artist.name}</h4>
                    <p className="text-muted small mb-3" style={{ fontWeight: 500, textTransform: 'uppercase', letterSpacing: '1px' }}>
                        <i className="bi bi-person-fill"></i> {artist.gender}
                    </p>
                    <p className="text-secondary small mb-4 px-2" style={{ lineHeight: 1.6, minHeight: '40px' }}>
                        {artist.description || 'Passionate artist creating beautiful pieces.'}
                    </p>
                    <div className="d-flex justify-content-center align-items-center mb-4">
                        <span className="badge rounded-pill ar-count">
                            <i className="bi bi-palette-fill me-2" style={{ color: `#${dark}` }}></i>{artist.arts_count} Masterpieces
                        </span>
                    </div>
                    {/* Old page had placeholder social links (href="#"); kept as decoration */}
                    <div className="d-flex justify-content-center gap-4">
                        <span className="ar-social" style={{ color: `#${dark}` }}><i className="bi bi-instagram"></i></span>
                        <span className="ar-social" style={{ color: `#${dark}` }}><i className="bi bi-facebook"></i></span>
                        <span className="ar-social" style={{ color: `#${dark}` }}><i className="bi bi-twitter-x"></i></span>
                    </div>
                </div>
            </div>
        </div>
    );
};

const Artists = () => {
    const [artists, setArtists] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        axiosClient.get('/artists')
            .then((res) => setArtists(res.data.artists || []))
            .catch(() => setError('Could not load artists. Please try again.'))
            .finally(() => setLoading(false));
    }, []);

    return (
        <div className="ar-page">
            <div className="container py-5">
                <div className="text-center mb-5">
                    <h1 className="hero-title" style={{ fontFamily: "'Caveat', cursive", fontSize: '3.5rem', color: '#2C3E50' }}>Our Featured Artists</h1>
                    <p className="text-muted">Discover the brilliant minds behind the masterpiece collection at Fenaria.</p>
                </div>

                <div className="row g-4 justify-content-center">
                    {loading ? (
                        <div className="col-12 text-center py-5">
                            <div className="spinner-border text-dark" role="status"><span className="visually-hidden">Loading...</span></div>
                        </div>
                    ) : error ? (
                        <p className="col-12 text-center text-danger py-5">{error}</p>
                    ) : artists.length === 0 ? (
                        <div className="col-12 text-center py-5">
                            <i className="bi bi-brush text-muted mb-3" style={{ fontSize: '3rem' }}></i>
                            <h4 className="text-muted">No artists found at the moment.</h4>
                        </div>
                    ) : (
                        artists.map((artist) => <ArtistCard key={artist._id} artist={artist} />)
                    )}
                </div>
            </div>
        </div>
    );
};

export default Artists;
