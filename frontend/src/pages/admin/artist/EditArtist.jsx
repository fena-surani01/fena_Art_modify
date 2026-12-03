import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axiosClient from '../../../api/axiosClient';
import { ArtistForm } from './AddArtist';

// Ported from Art/admin/views/artist/editArtist.ejs
const EditArtist = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [form, setForm] = useState(null); // filled once the artist loads
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState(null);

    useEffect(() => {
        axiosClient.get(`/admin/artists/${id}`)
            .then((res) => {
                const a = res.data.data;
                setForm({
                    artist_name: a.name || '',
                    gender: a.gender || '',
                    email: a.email || '',
                    password: '', // never sent back; blank keeps it unchanged
                    description: a.description || '',
                    join_date: a.join_date ? a.join_date.split('T')[0] : '',
                    salary: a.salary ?? 0
                });
            })
            .catch((err) => setMessage({ type: 'danger', text: err.response?.data?.message || 'Something went wrong' }))
            .finally(() => setLoading(false));
    }, [id]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.artist_name.trim() || !form.gender || !form.email.trim()) {
            setMessage({ type: 'danger', text: 'Artist name, gender, and email are required' });
            return;
        }
        setSaving(true);
        try {
            const res = await axiosClient.put(`/admin/artists/${id}`, form);
            setMessage({ type: 'success', text: res.data.message });
            setTimeout(() => navigate('/admin/artist/view'), 700);
        } catch (err) {
            setMessage({ type: 'danger', text: err.response?.data?.message || 'Something went wrong' });
            setSaving(false);
        }
    };

    return (
        <>
            <div className="module-title">
                <h1 className="module-heading">Edit Artist</h1>
            </div>
            {loading ? (
                <div className="text-center py-5"><div className="spinner-border text-dark" role="status"></div></div>
            ) : !form ? (
                <p className="text-danger">{message?.text}</p>
            ) : (
                <ArtistForm form={form} setForm={setForm} onSubmit={handleSubmit} isEdit saving={saving} message={message} />
            )}
        </>
    );
};

export default EditArtist;
