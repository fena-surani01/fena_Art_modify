import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosClient from '../../../api/axiosClient';
import { useDialog } from '../../../components/DialogProvider';

// Ported from Art/admin/views/artImage/viewArtImage.ejs + public/js/artImage.js
const ViewArtImage = () => {
    const dialog = useDialog();
    const [images, setImages] = useState(null);
    const [filter, setFilter] = useState('All');
    const [error, setError] = useState('');

    const loadImages = () => {
        axiosClient.get('/admin/art-images')
            .then((res) => { setImages(res.data.images); setError(''); })
            .catch(() => setError('Could not load images.'));
    };

    useEffect(loadImages, []);

    const deleteImage = async (id) => {
        if (!(await dialog.confirm({ title: 'Delete image?', message: 'Are you sure you want to delete this image?', confirmText: 'Delete' }))) return;
        try {
            await axiosClient.delete(`/admin/art-images/${id}`);
            loadImages();
        } catch (err) {
            dialog.alert({ title: 'Error', message: err.response?.data?.message || 'Something went wrong', variant: 'danger' });
        }
    };

    const shown = (images || []).filter((img) => filter === 'All' || img.category === filter);

    return (
        <>
            <div className="module-title">
                <h2 className="module-heading">View Art Images</h2>
            </div>

            <div className="table-card">
                <div className="table-header">
                    <Link to="/admin/art-image/add" className="add-btn">
                        <i className="bi bi-plus-circle me-1"></i> Add Images
                    </Link>
                    <div className="d-flex align-items-center gap-2">
                        <label className="form-label mb-0 text-nowrap" htmlFor="categoryFilter">Category Filter:</label>
                        <select id="categoryFilter" className="form-select form-select-sm" style={{ width: 160 }}
                            value={filter} onChange={(e) => setFilter(e.target.value)}>
                            <option value="All">All</option>
                            <option value="Art">Art</option>
                            <option value="Custom Art">Custom Art</option>
                        </select>
                    </div>
                </div>

                {error && <p className="text-danger">{error}</p>}

                <table className="admin-table">
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>Type</th>
                            <th>Art Title / Request</th>
                            <th>Image</th>
                            <th className="text-center">Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {!images ? (
                            !error && <tr><td colSpan="5" className="text-center"><div className="spinner-border text-dark" role="status"></div></td></tr>
                        ) : shown.length === 0 ? (
                            <tr><td colSpan="5" className="text-center text-muted py-4">No images found for category "{filter}"</td></tr>
                        ) : shown.map((img, index) => {
                            const isCustom = img.category === 'Custom Art';
                            return (
                                <tr key={img._id}>
                                    <td className="fw-bold text-secondary">{index + 1}</td>
                                    <td>
                                        {isCustom
                                            ? <span className="badge bg-warning text-dark px-3 py-2 rounded-pill fw-bold">Custom Art</span>
                                            : <span className="badge bg-dark px-3 py-2 rounded-pill fw-bold">Art</span>}
                                    </td>
                                    <td className="fw-bold">
                                        {isCustom
                                            ? `${img.custom_request ? `REQ-${img.custom_request._id.slice(-6).toUpperCase()}` : 'REQ-?'} - ${img.custom_request?.user?.name || 'Customer'}`
                                            : img.art?.title || 'Untitled Art'}
                                    </td>
                                    <td><img src={img.url} className="table-img" alt="Art" /></td>
                                    <td className="text-center text-nowrap">
                                        <Link to={`/admin/art-image/edit/${img._id}`} className="action-btn edit-btn" title="Edit">
                                            <i className="bi bi-pencil-square"></i>
                                        </Link>
                                        <button type="button" className="action-btn delete-btn" title="Delete" onClick={() => deleteImage(img._id)}>
                                            <i className="bi bi-trash"></i>
                                        </button>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </>
    );
};

export default ViewArtImage;
