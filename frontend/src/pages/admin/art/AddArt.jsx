import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosClient from '../../../api/axiosClient';

// Ported from Art/admin/views/art/addArt.ejs + public/js/art.js. ArtForm is shared with EditArt.
const CATEGORIES = ['Portrait', 'Religious', 'Nature', 'Custom'];
const TYPES = ['Sketch', 'Painting', 'Digital Art', 'Pencil Art'];
const SIZES = ['A3', 'A4', 'A5'];

const EMPTY_ART = {
    title: '', description: '', category: '', art_type: '', artist_name: '', price: '', art_size: '', stock: 1
};

const Select = ({ label, name, value, onChange, placeholder, options }) => (
    <div className="mb-3">
        <label className="form-label" htmlFor={name}>{label}</label>
        <select id={name} name={name} className="form-select" value={value} onChange={onChange}>
            <option value="">{placeholder}</option>
            {/* Keep a saved value visible even if it is not in the list (older data) */}
            {(value && !options.includes(value) ? [...options, value] : options).map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
    </div>
);

// initial: art values; submit(form) returns the axios promise; button: submit label
export const ArtForm = ({ initial, submit, button }) => {
    const navigate = useNavigate();
    const [form, setForm] = useState(initial);
    const [artists, setArtists] = useState([]);
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        axiosClient.get('/admin/arts/artists')
            .then((res) => setArtists(res.data.artists))
            .catch(() => setArtists([]));
    }, []);

    const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const onSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSaving(true);
        try {
            await submit(form);
            navigate('/admin/art/view');
        } catch (err) {
            setError(err.response?.data?.message || 'Something went wrong');
            setSaving(false);
        }
    };

    // Keep the saved artist selectable even if that artist was removed
    const artistOptions = form.artist_name && !artists.includes(form.artist_name)
        ? [form.artist_name, ...artists] : artists;

    return (
        <div className="form-card">
            {error && <div className="alert alert-danger">{error}</div>}
            <form onSubmit={onSubmit}>
                <div className="mb-3">
                    <label className="form-label" htmlFor="title">Title</label>
                    <input type="text" id="title" name="title" className="form-control" placeholder="Enter art title"
                        value={form.title} onChange={onChange} />
                </div>
                <div className="mb-3">
                    <label className="form-label" htmlFor="description">Description</label>
                    <textarea id="description" name="description" className="form-control" placeholder="Enter description"
                        value={form.description} onChange={onChange}></textarea>
                </div>
                <Select label="Category" name="category" value={form.category} onChange={onChange}
                    placeholder="Select Category" options={CATEGORIES} />
                <Select label="Art Type" name="art_type" value={form.art_type} onChange={onChange}
                    placeholder="Select Type" options={TYPES} />
                <Select label="Artist" name="artist_name" value={form.artist_name} onChange={onChange}
                    placeholder="Select Artist" options={artistOptions} />
                <div className="mb-3">
                    <label className="form-label" htmlFor="price">Price</label>
                    <input type="number" id="price" name="price" className="form-control" placeholder="Enter price"
                        min="0" step="any" value={form.price} onChange={onChange} />
                </div>
                <Select label="Size" name="art_size" value={form.art_size} onChange={onChange}
                    placeholder="Select Size" options={SIZES} />
                <div className="mb-3">
                    <label className="form-label" htmlFor="stock">Quantity / Stock</label>
                    <input type="number" id="stock" name="stock" className="form-control" placeholder="Enter stock quantity"
                        min="0" step="1" value={form.stock} onChange={onChange} />
                </div>
                <button type="submit" className="submit-btn" disabled={saving}>
                    {saving ? <><span className="spinner-border spinner-border-sm"></span> Saving...</> : button}
                </button>
            </form>
        </div>
    );
};

const AddArt = () => (
    <>
        <div className="module-title">
            <h2 className="module-heading">Add Art</h2>
        </div>
        <ArtForm initial={EMPTY_ART} button="Add Art" submit={(form) => axiosClient.post('/admin/arts', form)} />
    </>
);

export default AddArt;
