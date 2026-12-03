import React, { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';

// Artist live-status pill from old header.ejs. Polls every 30s and refreshes
// immediately on the 'attendance:changed' event fired by the Attendance page.
const STYLE = { fontSize: '0.8rem', padding: '6px 12px', minWidth: 80, justifyContent: 'center' };

const AttendanceBadge = () => {
    const [state, setState] = useState(undefined); // undefined = loading, null = no record today

    useEffect(() => {
        const load = () => axiosClient.get('/admin/attendance/live-status')
            .then((res) => setState(res.data.success ? res.data.record || null : null))
            .catch(() => {});
        load();
        const t = setInterval(load, 30000);
        window.addEventListener('attendance:changed', load);
        return () => { clearInterval(t); window.removeEventListener('attendance:changed', load); };
    }, []);

    let cls = 'bg-secondary';
    let body = <><i className="bi bi-clock me-1"></i> Not Started</>;
    if (state === undefined) {
        body = <><span className="spinner-grow spinner-grow-sm me-1" aria-hidden="true" style={{ width: '0.6rem', height: '0.6rem' }}></span> Loading</>;
    } else if (state && (state.status === 'Leave' || state.status === 'Absent')) {
        cls = 'bg-danger';
        body = <><i className="bi bi-x-circle-fill me-1"></i> {state.status}</>;
    } else if (state?.last_check_in) {
        cls = 'bg-success';
        body = <><i className="bi bi-circle-fill me-1" style={{ fontSize: '0.5rem' }}></i> Active</>;
    } else if (state) {
        cls = 'bg-warning text-dark';
        body = <><i className="bi bi-pause-circle-fill me-1"></i> Break</>;
    }

    return <div className={`badge rounded-pill d-flex align-items-center me-2 ${cls}`} style={STYLE} role="status">{body}</div>;
};

export default AttendanceBadge;
