import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosClient from '../../../api/axiosClient';
import { tokenKey, userKey } from '../../../api/authStorage';
import { useDialog } from '../../../components/DialogProvider';

// Ported from Art/admin/views/artist/viewArtist.ejs + public/js/artist.js
const ViewArtist = () => {
    const dialog = useDialog();
    const [artists, setArtists] = useState(null);
    const [message, setMessage] = useState(null);

    const showError = (err) =>
        setMessage({ type: 'danger', text: err.response?.data?.message || 'Something went wrong' });

    const loadArtists = () => {
        axiosClient.get('/admin/artists')
            .then((res) => setArtists(res.data.data))
            .catch((err) => { setArtists([]); showError(err); });
    };

    useEffect(loadArtists, []);

    const deleteArtist = async (id) => {
        if (!(await dialog.confirm({ title: 'Delete artist?', message: 'Are you sure you want to delete this artist?', confirmText: 'Delete' }))) return;
        try {
            const res = await axiosClient.delete(`/admin/artists/${id}`);
            setMessage({ type: 'success', text: res.data.message });
            loadArtists();
        } catch (err) {
            showError(err);
        }
    };

    const loginAsArtist = async (id) => {
        if (!(await dialog.confirm({ title: 'Login as this artist?', message: 'You will leave the admin dashboard and continue as this artist.', confirmText: 'Login as Artist', variant: 'dark', icon: 'bi-box-arrow-in-right' }))) return;
        try {
            const res = await axiosClient.post(`/admin/artists/${id}/login-as`);
            localStorage.setItem(tokenKey(), res.data.token);
            localStorage.setItem(userKey(), JSON.stringify(res.data.user));
            window.location.href = '/admin/dashboard'; // full reload so AuthContext picks up the artist
        } catch (err) {
            showError(err);
        }
    };

    return (
        <>
            <div className="module-title">
                <h1 className="module-heading">View Artists</h1>
            </div>

            {message && (
                <div className={`alert alert-${message.type} alert-dismissible py-2`} role="alert">
                    {message.text}
                    <button type="button" className="btn-close" aria-label="Close" onClick={() => setMessage(null)}></button>
                </div>
            )}

            <div className="table-card">
                <div className="table-header">
                    <Link to="/admin/artist/add" className="add-btn">
                        <i className="bi bi-plus-circle"></i> Add Artist
                    </Link>
                </div>

                <div className="table-responsive">
                    <table className="table admin-table align-middle">
                        <thead>
                            <tr>
                                <th>#</th>
                                <th>Artist Name</th>
                                <th>Email</th>
                                <th>Gender</th>
                                <th>Description</th>
                                <th>Created Date</th>
                                <th className="text-center">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {artists === null ? (
                                <tr><td colSpan="7" className="text-center text-muted">Loading artists...</td></tr>
                            ) : artists.length === 0 ? (
                                <tr><td colSpan="7" className="text-center text-muted">No artists found</td></tr>
                            ) : artists.map((artist, index) => (
                                <tr key={artist._id}>
                                    <td>{index + 1}</td>
                                    <td>{artist.name}</td>
                                    <td>{artist.email || 'N/A'}</td>
                                    <td>{artist.gender}</td>
                                    <td>{artist.description ? artist.description.substring(0, 30) + '...' : 'N/A'}</td>
                                    <td>{new Date(artist.createdAt).toLocaleDateString()}</td>
                                    <td className="text-center text-nowrap">
                                        <Link to={`/admin/artist/edit/${artist._id}`} className="action-btn edit-btn" title="Edit">
                                            <i className="bi bi-pencil-square"></i>
                                        </Link>
                                        <button className="action-btn delete-btn" onClick={() => deleteArtist(artist._id)} title="Delete">
                                            <i className="bi bi-trash"></i>
                                        </button>
                                        <button className="action-btn login-btn" onClick={() => loginAsArtist(artist._id)} title="Login as Artist">
                                            <i className="bi bi-box-arrow-in-right"></i>
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </>
    );
};

export default ViewArtist;
