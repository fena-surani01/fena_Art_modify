import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosClient from '../../../api/axiosClient';

// Ported from Art/admin/views/artist/addArtist.ejs; EditArtist reuses ArtistForm
const EMPTY_ARTIST = {
    artist_name: '', gender: '', email: '', password: '', description: '', join_date: '', salary: ''
};

export const ArtistForm = ({ form, setForm, onSubmit, isEdit, saving, message }) => {
    const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    return (
        <div className="form-card">
            <form onSubmit={onSubmit}>
                <div className="mb-3">
                    <label className="form-label" htmlFor="artist_name">Artist Name</label>
                    <input type="text" name="artist_name" id="artist_name" className="form-control"
                        placeholder="Enter artist name" value={form.artist_name} onChange={set} />
                </div>

                <div className="mb-3">
                    <label className="form-label" htmlFor="gender">Gender</label>
                    <select name="gender" id="gender" className="form-select" value={form.gender} onChange={set}>
                        <option value="">Select Gender</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                    </select>
                </div>

                <div className="mb-3">
                    <label className="form-label" htmlFor="email">Login Email</label>
                    <input type="email" name="email" id="email" className="form-control"
                        placeholder="Enter artist login email" value={form.email} onChange={set} />
                </div>

                <div className="mb-3">
                    <label className="form-label" htmlFor="password">
                        {isEdit ? 'Login Password (Leave blank to keep unchanged)' : 'Login Password (Hover to show)'}
                    </label>
                    <input type="password" name="password" id="password" className="form-control"
                        placeholder={isEdit ? '' : 'Enter artist login password'} value={form.password} onChange={set}
                        autoComplete="new-password" title="Hover to view password"
                        onMouseOver={(e) => { e.target.type = 'text'; }} onMouseOut={(e) => { e.target.type = 'password'; }} />
                </div>

                <div className="mb-3">
                    <label className="form-label" htmlFor="description">Artist Description (Optional)</label>
                    <textarea name="description" id="description" className="form-control" rows="3"
                        placeholder="Enter artist description..." value={form.description} onChange={set}></textarea>
                </div>

                <div className="mb-3">
                    <label className="form-label" htmlFor="join_date">Join Date</label>
                    <input type="date" name="join_date" id="join_date" className="form-control"
                        value={form.join_date} onChange={set} />
                </div>

                <div className="mb-3">
                    <label className="form-label" htmlFor="salary">Monthly Salary (₹)</label>
                    <input type="number" step="0.01" min="0" name="salary" id="salary" className="form-control"
                        placeholder="Enter artist salary" value={form.salary} onChange={set} />
                </div>

                {message && <div className={`alert alert-${message.type} py-2`} role="alert">{message.text}</div>}

                <button type="submit" className="submit-btn" disabled={saving}>
                    {isEdit ? 'Update Artist' : 'Add Artist'}
                </button>
            </form>
        </div>
    );
};

const AddArtist = () => {
    const navigate = useNavigate();
    const [form, setForm] = useState(EMPTY_ARTIST);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState(null);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.artist_name.trim() || !form.gender || !form.email.trim() || !form.password) {
            setMessage({ type: 'danger', text: 'Artist name, gender, email, and password are required !!' });
            return;
        }
        setSaving(true);
        try {
            const res = await axiosClient.post('/admin/artists', form);
            setMessage({ type: 'success', text: res.data.message });
            setForm(EMPTY_ARTIST);
            setTimeout(() => navigate('/admin/artist/view'), 400);
        } catch (err) {
            setMessage({ type: 'danger', text: err.response?.data?.message || 'Something went wrong' });
            setSaving(false);
        }
    };

    return (
        <>
            <div className="module-title">
                <h1 className="module-heading">Add Artist</h1>
            </div>
            <ArtistForm form={form} setForm={setForm} onSubmit={handleSubmit} saving={saving} message={message} />
        </>
    );
};

export default AddArtist;
