import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axiosClient from '../../../api/axiosClient';
import fileToDataUrl from '../../../utils/fileToDataUrl';
import { TargetFields, Previews } from './AddArtImage';

// Ported from Art/admin/views/artImage/editArtImage.ejs + public/js/artImage.js
const EditArtImage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [form, setForm] = useState(null);
    const [currentUrl, setCurrentUrl] = useState('');
    const [files, setFiles] = useState([]);
    const [loadError, setLoadError] = useState('');
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        axiosClient.get(`/admin/art-images/${id}`)
            .then((res) => {
                const img = res.data.image;
                setForm({ category: img.category, art: img.art || '', custom_request: img.custom_request || '' });
                setCurrentUrl(img.url);
            })
            .catch((err) => setLoadError(err.response?.data?.message || 'Could not load image.'));
    }, [id]);

    const onSubmit = async (e) => {
        e.preventDefault();
        if (!form.category) return setError('Please select an Art Category');
        setError('');
        setSaving(true);
        try {
            const image = files[0] ? await fileToDataUrl(files[0]) : undefined;
            await axiosClient.put(`/admin/art-images/${id}`, { ...form, image });
            navigate('/admin/art-image/view');
        } catch (err) {
            setError(err.response?.data?.message || 'Something went wrong');
            setSaving(false);
        }
    };

    return (
        <>
            <div className="module-title">
                <h2 className="module-heading">Edit Art Image</h2>
            </div>

            {loadError ? <p className="text-danger">{loadError}</p>
                : !form ? <div className="text-center py-5"><div className="spinner-border text-dark" role="status"></div></div>
                    : (
                        <div className="form-card">
                            {error && <div className="alert alert-danger">{error}</div>}
                            <form onSubmit={onSubmit}>
                                <TargetFields form={form} setForm={setForm} />

                                <div className="mb-3">
                                    <label className="form-label d-block">Current Image</label>
                                    <img src={currentUrl} className="preview-img" alt="Current" />
                                </div>

                                <div className="mb-3">
                                    <label className="form-label" htmlFor="image">Change Image</label>
                                    <input type="file" id="image" className="form-control" accept="image/*"
                                        onChange={(e) => setFiles([...e.target.files].slice(0, 1))} />
                                </div>

                                <Previews files={files} />

                                <button type="submit" className="submit-btn mt-3" disabled={saving}>
                                    {saving ? <><span className="spinner-border spinner-border-sm"></span> Updating...</> : 'Update Image'}
                                </button>
                            </form>
                        </div>
                    )}
        </>
    );
};

export default EditArtImage;
