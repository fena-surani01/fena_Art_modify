import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosClient from '../../../api/axiosClient';
import fileToDataUrl from '../../../utils/fileToDataUrl';

// Ported from Art/admin/views/artImage/addArtImage.ejs + public/js/artImage.js.
// TargetFields and Previews are shared with EditArtImage.

// Category select + the Art / Custom Art dropdown that matches it
export const TargetFields = ({ form, setForm }) => {
    const [options, setOptions] = useState({ arts: [], customRequests: [] });

    useEffect(() => {
        axiosClient.get('/admin/art-images/options')
            .then((res) => setOptions(res.data))
            .catch(() => setOptions({ arts: [], customRequests: [] }));
    }, []);

    // Switching category clears the other selection, like the old page
    const onCategory = (e) => setForm({ ...form, category: e.target.value, art: '', custom_request: '' });

    return (
        <>
            <div className="mb-3">
                <label className="form-label" htmlFor="category">Art Category</label>
                <select id="category" className="form-select" value={form.category} onChange={onCategory}>
                    <option value="">Select Category</option>
                    <option value="Art">Art</option>
                    <option value="Custom Art">Custom Art</option>
                </select>
            </div>

            {form.category === 'Art' && (
                <div className="mb-3">
                    <label className="form-label" htmlFor="art">Select Art</label>
                    <select id="art" className="form-select" value={form.art}
                        onChange={(e) => setForm({ ...form, art: e.target.value })}>
                        <option value="">Select Art</option>
                        {options.arts.map((a) => <option key={a._id} value={a._id}>{a.title}</option>)}
                    </select>
                </div>
            )}

            {form.category === 'Custom Art' && (
                <div className="mb-3">
                    <label className="form-label" htmlFor="custom_request">Select Custom Art</label>
                    <select id="custom_request" className="form-select" value={form.custom_request}
                        onChange={(e) => setForm({ ...form, custom_request: e.target.value })}>
                        <option value="">Select Custom Art</option>
                        {options.customRequests.map((r) => (
                            <option key={r._id} value={r._id}>REQ-{r._id.slice(-6).toUpperCase()} - {r.customer_name}</option>
                        ))}
                    </select>
                </div>
            )}
        </>
    );
};

// Previews of the picked files before upload.
// shortcut: object URLs are never revoked (tiny leak per pick), fine for an admin form
export const Previews = ({ files }) => {
    const urls = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
    return (
        <div className="image-preview-box">
            {urls.map((url) => <img key={url} src={url} className="preview-img" alt="Preview" />)}
        </div>
    );
};

const AddArtImage = () => {
    const navigate = useNavigate();
    const [form, setForm] = useState({ category: '', art: '', custom_request: '' });
    const [files, setFiles] = useState([]);
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);

    const onSubmit = async (e) => {
        e.preventDefault();
        if (!form.category) return setError('Please select an Art Category');
        setError('');
        setSaving(true);
        try {
            const images = await Promise.all(files.map(fileToDataUrl));
            await axiosClient.post('/admin/art-images', { ...form, images });
            navigate('/admin/art-image/view');
        } catch (err) {
            setError(err.response?.data?.message || 'Something went wrong');
            setSaving(false);
        }
    };

    return (
        <>
            <div className="module-title">
                <h2 className="module-heading">Add Art Images</h2>
            </div>

            <div className="form-card">
                {error && <div className="alert alert-danger">{error}</div>}
                <form onSubmit={onSubmit}>
                    <TargetFields form={form} setForm={setForm} />

                    <div className="mb-3">
                        <label className="form-label" htmlFor="images">Select Images</label>
                        <input type="file" id="images" className="form-control" multiple accept="image/*"
                            onChange={(e) => setFiles([...e.target.files])} />
                    </div>

                    <Previews files={files} />

                    <button type="submit" className="submit-btn mt-3" disabled={saving}>
                        {saving ? <><span className="spinner-border spinner-border-sm"></span> Uploading...</> : 'Add Images'}
                    </button>
                </form>
            </div>
        </>
    );
};

export default AddArtImage;
