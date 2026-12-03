import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import axiosClient from '../../../api/axiosClient';
import { ArtForm } from './AddArt';

// Ported from Art/admin/views/art/editArt.ejs + public/js/art.js
const EditArt = () => {
    const { id } = useParams();
    const [art, setArt] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        axiosClient.get(`/admin/arts/${id}`)
            .then((res) => setArt(res.data.art))
            .catch((err) => setError(err.response?.data?.message || 'Could not load art.'));
    }, [id]);

    return (
        <>
            <div className="module-title">
                <h2 className="module-heading">Edit Art</h2>
            </div>
            {error ? <p className="text-danger">{error}</p>
                : !art ? <div className="text-center py-5"><div className="spinner-border text-dark" role="status"></div></div>
                    : <ArtForm initial={art} button="Update Art" submit={(form) => axiosClient.put(`/admin/arts/${id}`, form)} />}
        </>
    );
};

export default EditArt;
