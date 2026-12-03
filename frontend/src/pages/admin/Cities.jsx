import React, { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import { useDialog } from '../../components/DialogProvider';

// Ported from Art/admin/views/cities.ejs
const Cities = () => {
    const dialog = useDialog();
    const [cities, setCities] = useState(null);
    const [states, setStates] = useState([]);
    const [error, setError] = useState('');
    const [showAdd, setShowAdd] = useState(false);
    const [form, setForm] = useState({ state_id: '', city_name: '' });
    const [saving, setSaving] = useState(false);

    const load = () => {
        Promise.all([axiosClient.get('/admin/locations/cities'), axiosClient.get('/admin/locations/states')])
            .then(([c, s]) => { setCities(c.data.cities); setStates(s.data.states); setError(''); })
            .catch(() => setError('Could not load cities.'));
    };
    useEffect(load, []);

    const addCity = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            await axiosClient.post('/admin/locations/cities', form);
            setShowAdd(false);
            setForm({ state_id: '', city_name: '' });
            load();
        } catch (err) {
            dialog.alert({ title: 'Error', message: err.response?.data?.message || 'Error adding city', variant: 'danger' });
        } finally {
            setSaving(false);
        }
    };

    const toggle = async (id) => {
        try {
            const res = await axiosClient.put(`/admin/locations/cities/${id}/toggle`);
            setCities((list) => list.map((c) => (c._id === id ? { ...c, is_active: res.data.is_active } : c)));
        } catch (err) {
            dialog.alert({ title: 'Error', message: err.response?.data?.message || 'Error updating status', variant: 'danger' });
        }
    };

    const remove = async (id) => {
        if (!(await dialog.confirm({ title: 'Delete city?', message: 'Are you sure you want to delete this city?', confirmText: 'Delete' }))) return;
        try {
            await axiosClient.delete(`/admin/locations/cities/${id}`);
            setCities((list) => list.filter((c) => c._id !== id));
        } catch (err) {
            dialog.alert({ title: 'Error', message: err.response?.data?.message || 'Error deleting city', variant: 'danger' });
        }
    };

    return (
        <>
            <div className="module-title d-flex justify-content-between align-items-center">
                <h2 className="module-heading"><i className="bi bi-pin-map"></i> Manage Cities</h2>
                <button className="btn btn-dark fw-bold" onClick={() => setShowAdd(true)}>
                    <i className="bi bi-plus-lg me-1"></i> Add City
                </button>
            </div>

            <div className="table-card mt-4">
                <div className="table-responsive">
                    <table className="table table-hover align-middle">
                        <thead className="table-light">
                            <tr>
                                <th width="10%">#</th>
                                <th width="35%">City Name</th>
                                <th width="25%">State</th>
                                <th width="15%">Status</th>
                                <th width="15%" className="text-end">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {error ? (
                                <tr><td colSpan="5" className="text-center py-5 text-danger">{error}</td></tr>
                            ) : !cities ? (
                                <tr><td colSpan="5" className="text-center py-5"><div className="spinner-border text-dark" role="status"></div></td></tr>
                            ) : cities.length === 0 ? (
                                <tr><td colSpan="5" className="text-center py-5 text-muted">No cities found.</td></tr>
                            ) : cities.map((c, i) => (
                                <tr key={c._id}>
                                    <td>#{i + 1}</td>
                                    <td className="fw-bold">{c.city_name}</td>
                                    <td><span className="badge bg-secondary">{c.state?.state_name || '-'}</span></td>
                                    <td>
                                        <div className="form-check form-switch">
                                            <input className="form-check-input" type="checkbox" role="switch" id={`ct-${c._id}`}
                                                checked={c.is_active} onChange={() => toggle(c._id)}
                                                style={{ cursor: 'pointer', transform: 'scale(1.2)' }} />
                                            <label htmlFor={`ct-${c._id}`} className={`form-check-label fw-semibold ms-2 ${c.is_active ? 'text-success' : 'text-danger'}`}>
                                                {c.is_active ? 'Active' : 'Inactive'}
                                            </label>
                                        </div>
                                    </td>
                                    <td className="text-end">
                                        <button className="btn btn-sm btn-outline-danger" onClick={() => remove(c._id)}>
                                            <i className="bi bi-trash"></i> Delete
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {showAdd && (
                <>
                    <div className="modal d-block" tabIndex="-1" role="dialog" aria-modal="true">
                        <div className="modal-dialog modal-dialog-centered">
                            <div className="modal-content">
                                <form onSubmit={addCity}>
                                    <div className="modal-header">
                                        <h5 className="modal-title fw-bold">Add New City</h5>
                                        <button type="button" className="btn-close" aria-label="Close" onClick={() => setShowAdd(false)}></button>
                                    </div>
                                    <div className="modal-body">
                                        <div className="mb-3">
                                            <label className="form-label" htmlFor="state_id">State</label>
                                            <select id="state_id" className="form-select" required value={form.state_id}
                                                onChange={(e) => setForm({ ...form, state_id: e.target.value })}>
                                                <option value="" disabled>Select a state...</option>
                                                {states.map((s) => <option key={s._id} value={s._id}>{s.state_name}</option>)}
                                            </select>
                                        </div>
                                        <div className="mb-3">
                                            <label className="form-label" htmlFor="city_name">City Name</label>
                                            <input id="city_name" type="text" className="form-control" required placeholder="e.g. Ahmedabad"
                                                value={form.city_name} onChange={(e) => setForm({ ...form, city_name: e.target.value })} />
                                        </div>
                                    </div>
                                    <div className="modal-footer">
                                        <button type="button" className="btn btn-secondary" onClick={() => setShowAdd(false)}>Cancel</button>
                                        <button type="submit" className="btn btn-dark" disabled={saving}>Add City</button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>
                    <div className="modal-backdrop fade show"></div>
                </>
            )}
        </>
    );
};

export default Cities;
