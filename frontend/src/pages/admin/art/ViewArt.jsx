import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosClient from '../../../api/axiosClient';
import { useDialog } from '../../../components/DialogProvider';

// Ported from Art/admin/views/art/viewArt.ejs + public/js/art.js
const ViewArt = () => {
    const dialog = useDialog();
    const [arts, setArts] = useState(null);
    const [error, setError] = useState('');

    const loadArts = () => {
        axiosClient.get('/admin/arts')
            .then((res) => { setArts(res.data.arts); setError(''); })
            .catch(() => setError('Could not load arts.'));
    };

    useEffect(loadArts, []);

    const deleteArt = async (id) => {
        if (!(await dialog.confirm({ title: 'Delete art?', message: 'Are you sure you want to delete this art? Its images will be deleted too.', confirmText: 'Delete' }))) return;
        try {
            await axiosClient.delete(`/admin/arts/${id}`);
            loadArts();
        } catch (err) {
            dialog.alert({ title: 'Error', message: err.response?.data?.message || 'Something went wrong', variant: 'danger' });
        }
    };

    return (
        <>
            <div className="module-title">
                <h2 className="module-heading">View Arts</h2>
            </div>

            <div className="table-card">
                <div className="table-header">
                    <Link to="/admin/art/add" className="add-btn">
                        <i className="bi bi-plus-circle"></i> Add Art
                    </Link>
                </div>

                {error && <p className="text-danger">{error}</p>}

                <table className="admin-table">
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>Title</th>
                            <th>Artist</th>
                            <th>Category</th>
                            <th>Type</th>
                            <th>Size</th>
                            <th>Price</th>
                            <th>Qty</th>
                            <th>Created Date</th>
                            <th className="text-center">Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {!arts ? (
                            !error && <tr><td colSpan="10" className="text-center"><div className="spinner-border text-dark" role="status"></div></td></tr>
                        ) : arts.length === 0 ? (
                            <tr><td colSpan="10" className="text-center text-muted">No arts found</td></tr>
                        ) : arts.map((art, index) => (
                            <tr key={art._id}>
                                {/* Red left edge marks out-of-stock rows, like the old page */}
                                <td style={{ borderLeft: `5px solid ${art.stock <= 0 ? '#dc3545' : 'transparent'}` }}>{index + 1}</td>
                                <td className="fw-bold">{art.title}</td>
                                <td>{art.artist_name}</td>
                                <td>{art.category}</td>
                                <td>{art.art_type}</td>
                                <td>{art.art_size}</td>
                                <td>₹{art.price}</td>
                                <td>
                                    {art.stock <= 0
                                        ? <span className="badge bg-danger rounded-pill"><i className="bi bi-exclamation-triangle-fill me-1"></i> Out of Stock</span>
                                        : <span className="fw-semibold">{art.stock}</span>}
                                </td>
                                <td>{new Date(art.createdAt).toLocaleDateString()}</td>
                                <td className="text-center text-nowrap">
                                    <Link to={`/admin/art/edit/${art._id}`} className="action-btn edit-btn" title="Edit">
                                        <i className="bi bi-pencil-square"></i>
                                    </Link>
                                    <button type="button" className="action-btn delete-btn" title="Delete" onClick={() => deleteArt(art._id)}>
                                        <i className="bi bi-trash"></i>
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </>
    );
};

export default ViewArt;
