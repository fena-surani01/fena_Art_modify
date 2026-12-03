import React, { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import { userKey } from '../../api/authStorage';

// Ported from Art/admin/views/profile.ejs. Artists also see their join date and salary (read-only).
const InfoBox = ({ icon, label, children, wide }) => (
    <div className={wide ? 'col-md-12' : 'col-md-6'}>
        <div className="profile-info-box d-flex align-items-start p-3 rounded-3">
            <div className="profile-icon-box me-3 mt-1"><i className={`bi ${icon} fs-4`}></i></div>
            <div style={{ overflow: 'hidden' }}>
                <div className="small text-muted fw-semibold mb-1 text-uppercase" style={{ letterSpacing: '0.5px', fontSize: '0.75rem' }}>{label}</div>
                <div className="fw-bold text-dark fs-5 text-truncate">{children}</div>
            </div>
        </div>
    </div>
);

const formatDate = (d) => new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

const Profile = () => {
    const [profile, setProfile] = useState(null);
    const [form, setForm] = useState({ name: '', email: '', password: '' });
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState(null);
    const [loadError, setLoadError] = useState('');

    useEffect(() => {
        axiosClient.get('/admin/profile')
            .then((res) => {
                setProfile(res.data.user);
                setForm({ name: res.data.user.name, email: res.data.user.email, password: '' });
            })
            .catch(() => setLoadError('Could not load profile.'));
    }, []);

    const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        const name = form.name.trim();
        const email = form.email.trim();
        if (!name || !email) {
            setMessage({ type: 'danger', text: 'Name and Email are required fields.' });
            return;
        }
        setSaving(true);
        try {
            const res = await axiosClient.put('/admin/profile', { name, email, password: form.password });
            localStorage.setItem(userKey(), JSON.stringify(res.data.user));
            setMessage({ type: 'success', text: res.data.message });
            // Reload like the old page so the header/AuthContext show the new name
            setTimeout(() => window.location.reload(), 1500);
        } catch (err) {
            setMessage({ type: 'danger', text: err.response?.data?.message || 'Something went wrong.' });
            setSaving(false);
        }
    };

    if (loadError) return <p className="text-danger">{loadError}</p>;
    if (!profile) {
        return <div className="text-center py-5"><div className="spinner-border text-dark" role="status"></div></div>;
    }

    const isArtist = profile.role === 'artist';
    const displayName = profile.name || (profile.role === 'admin' ? 'Administrator' : 'User');

    return (
        <>
            <div className="module-title mb-4">
                <h2 className="module-heading">My Profile</h2>
            </div>

            <div className="row justify-content-center">
                <div className="col-lg-8">
                    <div className="profile-card p-0 overflow-hidden">

                        {/* Profile Header */}
                        <div className="profile-header d-flex align-items-center p-4" style={{ gap: '1.25rem' }}>
                            <div className="profile-avatar">{displayName.charAt(0)}</div>
                            <div>
                                <h4 className="fw-bold mb-1" style={{ color: '#212529', fontSize: '1.4rem' }}>{displayName}</h4>
                                <span className="badge rounded-pill px-2 py-1 profile-role-badge">
                                    <i className="bi bi-shield-check me-1"></i> {profile.role}
                                </span>
                            </div>
                        </div>

                        {/* Profile Body */}
                        <div className="profile-body p-5 bg-white">
                            <div className="row g-4">
                                <InfoBox icon="bi-person-fill" label="Full Name">{displayName}</InfoBox>
                                <InfoBox icon="bi-envelope-fill" label="Email Address">
                                    <span title={profile.email}>{profile.email || 'N/A'}</span>
                                </InfoBox>
                                <InfoBox icon="bi-key-fill" label="Password">********</InfoBox>
                                {isArtist && (
                                    <>
                                        <InfoBox icon="bi-calendar-check-fill" label="Join Date">
                                            {formatDate(profile.join_date || profile.createdAt)}
                                        </InfoBox>
                                        <InfoBox icon="bi-cash-stack" label="Monthly Salary" wide>
                                            <span className="text-success">₹{(profile.salary || 0).toLocaleString('en-IN')}</span>
                                        </InfoBox>
                                    </>
                                )}
                            </div>

                            <div className="text-center mt-5">
                                <button type="button" className="btn px-4 py-2 fw-bold profile-edit-btn" data-bs-toggle="modal" data-bs-target="#editProfileModal">
                                    <i className="bi bi-pencil-square me-2"></i> Edit Profile Information
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Edit Profile Modal */}
            <div className="modal fade" id="editProfileModal" tabIndex="-1" aria-labelledby="editProfileModalLabel" aria-hidden="true">
                <div className="modal-dialog modal-dialog-centered">
                    <form className="modal-content border-0 shadow" style={{ borderRadius: 16, overflow: 'hidden' }} onSubmit={handleSubmit}>
                        <div className="modal-header text-white" style={{ backgroundColor: '#212529', borderBottom: 'none' }}>
                            <h5 className="modal-title fw-bold" id="editProfileModalLabel">
                                <i className="bi bi-pencil-square me-2"></i>Edit Profile
                            </h5>
                            <button type="button" className="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
                        </div>
                        <div className="modal-body p-4 bg-light">
                            <div className="mb-3">
                                <label className="form-label fw-bold text-dark" htmlFor="editName">Name</label>
                                <div className="input-group">
                                    <span className="input-group-text bg-white border-end-0"><i className="bi bi-person text-muted"></i></span>
                                    <input type="text" id="editName" name="name" className="form-control border-start-0" value={form.name} onChange={set} required />
                                </div>
                            </div>
                            <div className="mb-3">
                                <label className="form-label fw-bold text-dark" htmlFor="editEmail">Email</label>
                                <div className="input-group">
                                    <span className="input-group-text bg-white border-end-0"><i className="bi bi-envelope text-muted"></i></span>
                                    <input type="email" id="editEmail" name="email" className="form-control border-start-0" value={form.email} onChange={set} required />
                                </div>
                            </div>
                            <div className="mb-3">
                                {/* Old page pre-filled the plaintext password; passwords are hashed now, so blank = keep current */}
                                <label className="form-label fw-bold text-dark" htmlFor="editPassword">Password</label>
                                <div className="input-group">
                                    <span className="input-group-text bg-white border-end-0"><i className="bi bi-lock text-muted"></i></span>
                                    <input type="password" id="editPassword" name="password" className="form-control border-start-0" value={form.password}
                                        onChange={set} autoComplete="new-password" placeholder="Leave blank to keep current password"
                                        onMouseOver={(e) => { e.target.type = 'text'; }} onMouseOut={(e) => { e.target.type = 'password'; }} />
                                </div>
                            </div>
                            {message && <div className={`alert alert-${message.type} py-2 mb-0`} role="alert">{message.text}</div>}
                        </div>
                        <div className="modal-footer bg-light border-top-0 d-flex justify-content-between">
                            <button type="button" className="btn btn-secondary px-4 fw-bold rounded-3" data-bs-dismiss="modal">Cancel</button>
                            <button type="submit" className="btn px-4 fw-bold rounded-3 text-white" style={{ backgroundColor: '#212529' }} disabled={saving}>
                                {saving ? <><span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Saving...</> : 'Save Changes'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </>
    );
};

export default Profile;
