import React, { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import { useDialog } from '../../components/DialogProvider';

// Ported from Art/admin/views/states.ejs
const States = () => {
    const dialog = useDialog();
    const [states, setStates] = useState(null);
    const [error, setError] = useState('');
    const [showAdd, setShowAdd] = useState(false);
    const [name, setName] = useState('');
    const [saving, setSaving] = useState(false);

    const load = () => {
        axiosClient.get('/admin/locations/states')
            .then((res) => { setStates(res.data.states); setError(''); })
            .catch(() => setError('Could not load states.'));
    };
    useEffect(load, []);

    const addState = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            await axiosClient.post('/admin/locations/states', { state_name: name });
            setShowAdd(false);
            setName('');
            load();
        } catch (err) {
            dialog.alert({ title: 'Error', message: err.response?.data?.message || 'Error adding state', variant: 'danger' });
        } finally {
            setSaving(false);
        }
    };

    const toggle = async (id) => {
        try {
            const res = await axiosClient.put(`/admin/locations/states/${id}/toggle`);
            setStates((list) => list.map((s) => (s._id === id ? { ...s, is_active: res.data.is_active } : s)));
        } catch (err) {
            dialog.alert({ title: 'Error', message: err.response?.data?.message || 'Error updating status', variant: 'danger' });
        }
    };

    const remove = async (id) => {
        if (!(await dialog.confirm({ title: 'Delete state?', message: 'All cities linked to this state will also be deleted.', confirmText: 'Delete' }))) return;
        try {
            await axiosClient.delete(`/admin/locations/states/${id}`);
            setStates((list) => list.filter((s) => s._id !== id));
        } catch (err) {
            dialog.alert({ title: 'Error', message: err.response?.data?.message || 'Error deleting state', variant: 'danger' });
        }
    };

    return (
        <>
            <div className="module-title d-flex justify-content-between align-items-center">
                <h2 className="module-heading"><i className="bi bi-map"></i> Manage States</h2>
                <button className="btn btn-dark fw-bold" onClick={() => setShowAdd(true)}>
                    <i className="bi bi-plus-lg me-1"></i> Add State
                </button>
            </div>

            <div className="table-card mt-4">
                <div className="table-responsive">
                    <table className="table table-hover align-middle">
                        <thead className="table-light">
                            <tr>
                                <th width="10%">#</th>
                                <th width="50%">State Name</th>
                                <th width="20%">Status</th>
                                <th width="20%" className="text-end">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {error ? (
                                <tr><td colSpan="4" className="text-center py-5 text-danger">{error}</td></tr>
                            ) : !states ? (
                                <tr><td colSpan="4" className="text-center py-5"><div className="spinner-border text-dark" role="status"></div></td></tr>
                            ) : states.length === 0 ? (
                                <tr><td colSpan="4" className="text-center py-5 text-muted">No states found.</td></tr>
                            ) : states.map((s, i) => (
                                <tr key={s._id}>
                                    <td>#{i + 1}</td>
                                    <td className="fw-bold">{s.state_name}</td>
                                    <td>
                                        <div className="form-check form-switch">
                                            <input className="form-check-input" type="checkbox" role="switch" id={`st-${s._id}`}
                                                checked={s.is_active} onChange={() => toggle(s._id)}
                                                style={{ cursor: 'pointer', transform: 'scale(1.2)' }} />
                                            <label htmlFor={`st-${s._id}`} className={`form-check-label fw-semibold ms-2 ${s.is_active ? 'text-success' : 'text-danger'}`}>
                                                {s.is_active ? 'Active' : 'Inactive'}
                                            </label>
                                        </div>
                                    </td>
                                    <td className="text-end">
                                        <button className="btn btn-sm btn-outline-danger" onClick={() => remove(s._id)}>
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
                                <form onSubmit={addState}>
                                    <div className="modal-header">
                                        <h5 className="modal-title fw-bold">Add New State</h5>
                                        <button type="button" className="btn-close" aria-label="Close" onClick={() => setShowAdd(false)}></button>
                                    </div>
                                    <div className="modal-body">
                                        <div className="mb-3">
                                            <label className="form-label" htmlFor="state_name">State Name</label>
                                            <input id="state_name" type="text" className="form-control" required autoFocus
                                                placeholder="e.g. Gujarat" value={name} onChange={(e) => setName(e.target.value)} />
                                        </div>
                                    </div>
                                    <div className="modal-footer">
                                        <button type="button" className="btn btn-secondary" onClick={() => setShowAdd(false)}>Cancel</button>
                                        <button type="submit" className="btn btn-dark" disabled={saving}>Add State</button>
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

export default States;
