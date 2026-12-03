import React, { useCallback, useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { useDialog } from '../../components/DialogProvider';

// Ported from Art/admin/views/attendance.ejs: artist and admin views on one page.
const REQUIRED_SECONDS = 8.5 * 3600; // 8h 30m daily goal
const todayStr = () => new Date().toISOString().slice(0, 10); // UTC day, same as backend
const fmt = (secs) => `${Math.floor(secs / 3600)}h ${Math.floor((secs % 3600) / 60)}m`;
const since = (d, now) => (d ? Math.max(0, Math.floor((now - new Date(d)) / 1000)) : 0);
const fmtDay = (d, opts) => new Date(`${d}T00:00:00Z`).toLocaleDateString(undefined, { ...opts, timeZone: 'UTC' });
// Tells AttendanceBadge (navbar) to refresh right away
const notifyChanged = () => window.dispatchEvent(new Event('attendance:changed'));

const Flash = ({ msg }) => msg && (
    <div className={`alert alert-${msg.type} py-2`} role="alert">{msg.text}</div>
);

const StatusPill = ({ status }) => {
    const [cls, icon] = status === 'Present' ? ['success', 'bi-check-circle-fill']
        : status === 'Absent' || status === 'Leave' ? ['danger', 'bi-x-circle-fill']
        : status === 'Half Day' ? ['warning', 'bi-brightness-alt-high-fill']
        : ['secondary', 'bi-clock'];
    return (
        <span className={`badge rounded-pill bg-${cls} bg-opacity-10 text-${cls} border border-${cls} border-opacity-25 px-3 py-2`}>
            <i className={`bi ${icon} me-1`}></i> {cls === 'secondary' ? 'Upcoming' : status}
        </span>
    );
};

const ArtistView = () => {
    const dialog = useDialog();
    const [record, setRecord] = useState(undefined); // undefined = loading, null = not checked in
    const [week, setWeek] = useState([]);
    const [weekDate, setWeekDate] = useState(todayStr());
    const [now, setNow] = useState(() => new Date());
    const [busy, setBusy] = useState('');
    const [msg, setMsg] = useState(null);

    useEffect(() => {
        const t = setInterval(() => setNow(new Date()), 1000);
        return () => clearInterval(t);
    }, []);

    const loadLive = useCallback(() => {
        axiosClient.get('/admin/attendance/live-status')
            .then((res) => setRecord(res.data.record || null))
            .catch(() => setMsg({ type: 'danger', text: 'Could not load attendance status.' }));
    }, []);

    const loadWeek = useCallback((d) => {
        axiosClient.get('/admin/attendance/weekly', { params: { date: d } })
            .then((res) => setWeek(res.data.records || []))
            .catch(() => setMsg({ type: 'danger', text: 'Could not load weekly logs.' }));
    }, []);

    useEffect(() => { loadLive(); }, [loadLive]);
    useEffect(() => { if (weekDate) loadWeek(weekDate); }, [weekDate, loadWeek]);

    const act = (key, url, body, okText) => {
        setBusy(key);
        axiosClient.post(url, body)
            .then((res) => {
                setMsg({ type: res.data.success ? 'success' : 'warning', text: res.data.success ? okText : res.data.message });
                loadLive();
                loadWeek(weekDate);
                notifyChanged();
            })
            .catch((err) => setMsg({ type: 'danger', text: err.response?.data?.message || 'Something went wrong' }))
            .finally(() => setBusy(''));
    };

    const requestLeave = async (type) => {
        if (await dialog.confirm({ title: 'Mark leave?', message: `Are you sure you want to mark a ${type} leave for today?`, confirmText: 'Mark Leave', variant: 'warning', icon: 'bi-calendar-x' })) {
            act('leave', '/admin/attendance/leave', { type }, 'Leave status updated!');
        }
    };

    const onLeave = record && (record.status === 'Leave' || record.status === 'Absent');
    const working = record && !onLeave && !!record.last_check_in;
    const worked = (record?.total_worked_seconds || 0) + (working ? since(record.last_check_in, now) : 0);
    const pct = Math.min(100, (worked / REQUIRED_SECONDS) * 100);
    const loading = record === undefined;

    return (
        <div className="row g-4 mb-4">
            <div className="col-12"><Flash msg={msg} /></div>
            <div className="col-12">
                <div className="card p-0 overflow-hidden bg-dark text-white shadow-lg border-0" style={{ borderRadius: 16 }}>
                    <div className="row g-0">
                        <div className="col-md-7 p-3 d-flex flex-column justify-content-center border-end border-secondary border-opacity-25">
                            <div className="d-flex justify-content-between align-items-center mb-2">
                                <h6 className="text-uppercase text-white-50 fw-bold mb-0" style={{ letterSpacing: 1, fontSize: '0.8rem' }}>Today (Flexible Timings)</h6>
                                <div className="dropdown">
                                    <button className="btn btn-sm btn-outline-light rounded-pill dropdown-toggle px-2 py-0" style={{ fontSize: '0.8rem' }} type="button" data-bs-toggle="dropdown" disabled={busy === 'leave'}>
                                        <i className="bi bi-calendar2-minus"></i> Actions
                                    </button>
                                    <ul className="dropdown-menu dropdown-menu-end shadow border-0 dropdown-menu-dark">
                                        <li><button className="dropdown-item fw-bold text-warning" onClick={() => requestLeave('half')}>Mark Half Day</button></li>
                                        <li><button className="dropdown-item fw-bold text-danger" onClick={() => requestLeave('full')}>Mark Full Leave</button></li>
                                    </ul>
                                </div>
                            </div>

                            <div className="mb-3 mt-1">
                                <div className="d-flex justify-content-between mb-1">
                                    <span className="fs-5 fw-bold">{fmt(worked)}</span>
                                    <span className="text-white-50 fw-semibold align-self-end mb-1" style={{ fontSize: '0.8rem' }}>
                                        Remaining: <span className="text-light">{fmt(Math.max(0, REQUIRED_SECONDS - worked))}</span>
                                    </span>
                                </div>
                                <div className="progress" style={{ height: 10, backgroundColor: '#3a3a3a', borderRadius: 5 }}>
                                    <div className="progress-bar progress-bar-striped progress-bar-animated bg-light" style={{ width: `${pct}%`, borderRadius: 5 }}></div>
                                </div>
                            </div>

                            <div className="d-flex align-items-center gap-2 mt-auto pt-2 border-top border-secondary border-opacity-25">
                                <div className="rounded-circle bg-secondary bg-opacity-25 d-flex align-items-center justify-content-center" style={{ width: 32, height: 32 }}>
                                    <i className="bi bi-clock-history text-light fs-6"></i>
                                </div>
                                <div>
                                    <div className="text-white-50 text-uppercase fw-bold" style={{ letterSpacing: 0.5, fontSize: '0.7rem' }}>Avg Hrs / Day</div>
                                    <div className="fw-bold fs-6">8h 30m Goal</div>
                                </div>
                            </div>
                        </div>

                        <div className="col-md-5 p-3 d-flex flex-column align-items-center justify-content-center" style={{ background: 'linear-gradient(135deg, #2b2b2b 0%, #111 100%)' }}>
                            <div className="fw-bold text-white mb-1" style={{ fontSize: '2rem', letterSpacing: '-0.5px' }}>
                                {now.toLocaleTimeString([], { hour12: true })}
                            </div>
                            <div className="text-white-50 fw-bold mb-2" style={{ fontSize: '0.8rem' }}>
                                {now.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                            </div>

                            <div className="mb-2 px-3 py-1 rounded-pill bg-black bg-opacity-50 border border-secondary border-opacity-25 shadow-sm">
                                <span className="fw-bold" style={{ fontSize: '0.75rem' }}>
                                    {loading ? 'Loading status...'
                                        : onLeave ? <span className="text-danger">On Leave Today</span>
                                        : working ? <span className="text-success"><i className="bi bi-circle-fill" style={{ fontSize: '0.6rem' }}></i> Currently Working</span>
                                        : record ? <span className="text-warning"><i className="bi bi-pause-circle-fill"></i> On Break</span>
                                        : 'Not checked in yet.'}
                                </span>
                            </div>

                            <div className="d-flex flex-column gap-2 w-100 px-lg-4">
                                <button className="btn rounded-pill shadow-lg fw-bold d-flex align-items-center justify-content-center gap-2 text-white"
                                    disabled={loading || onLeave || working || !!busy}
                                    onClick={() => act('in', '/admin/attendance/check-in', {}, 'Checked in! Welcome back.')}
                                    style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', border: 'none', fontSize: '0.9rem', padding: '6px 12px' }}>
                                    {busy === 'in' ? <span className="spinner-border spinner-border-sm"></span> : <><i className="bi bi-fingerprint fs-6"></i> Web Clock-In</>}
                                </button>
                                <button className="btn rounded-pill shadow-lg fw-bold d-flex align-items-center justify-content-center gap-2 text-dark"
                                    disabled={loading || !working || !!busy}
                                    onClick={() => act('out', '/admin/attendance/check-out', {}, 'You are now on break.')}
                                    style={{ background: 'linear-gradient(135deg, #fcd34d 0%, #f59e0b 100%)', border: 'none', fontSize: '0.9rem', padding: '6px 12px' }}>
                                    {busy === 'out' ? <span className="spinner-border spinner-border-sm"></span> : <><i className="bi bi-cup-hot-fill fs-6"></i> Take a Break</>}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="col-12">
                <div className="table-card">
                    <div className="table-header">
                        <h5><i className="bi bi-calendar-range me-2"></i>Logs &amp; Requests</h5>
                        <div className="d-flex align-items-center gap-2">
                            <input type="date" className="form-control w-auto" value={weekDate} onChange={(e) => setWeekDate(e.target.value)} />
                            <button className="btn btn-dark d-flex align-items-center" onClick={() => loadWeek(weekDate)}>
                                <i className="bi bi-arrow-clockwise me-2"></i> Refresh
                            </button>
                        </div>
                    </div>
                    <table className="admin-table align-middle">
                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Status / Visual</th>
                                <th><i className="bi bi-clock-fill me-1"></i> Effective Hours</th>
                                <th><i className="bi bi-cup-hot-fill text-warning me-1"></i> Break Time</th>
                                <th><i className="bi bi-hourglass-split text-secondary me-1"></i> Total Time</th>
                            </tr>
                        </thead>
                        <tbody>
                            {week.length === 0 ? (
                                <tr><td colSpan="5" className="text-center text-muted py-5">No attendance records found.</td></tr>
                            ) : week.map((r) => {
                                // Running work/break time only counts for today; past days use their saved totals
                                const live = r.date === todayStr();
                                const work = (r.total_worked_seconds || 0) + (live ? since(r.last_check_in, now) : 0);
                                const brk = (r.total_break_seconds || 0) + (live ? since(r.last_break_time, now) : 0);
                                const [wh, bh, th] = [work, brk, work + brk].map(fmt);
                                return (
                                    <tr key={r.date}>
                                        <td className="fw-bold">{fmtDay(r.date, { weekday: 'short', month: 'short', day: 'numeric' })}</td>
                                        <td><StatusPill status={r.status} /></td>
                                        <td className="fw-bold">{wh}</td>
                                        <td className="fw-bold text-warning">{bh}</td>
                                        <td className="fw-bold text-secondary">{th}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

const ADMIN_BADGE = { Present: 'bg-success text-white', 'Half Day': 'bg-warning text-dark' };

const AdminView = () => {
    const [date, setDate] = useState(todayStr());
    const [data, setData] = useState(null);
    const [msg, setMsg] = useState(null);
    const [form, setForm] = useState({ artist_id: '', status: 'Present' });
    const [saving, setSaving] = useState(false);

    const loadDay = useCallback((d) => {
        axiosClient.get('/admin/attendance/daily', { params: { date: d } })
            .then((res) => setData(res.data))
            .catch(() => setMsg({ type: 'danger', text: 'Could not load attendance.' }));
    }, []);

    useEffect(() => { if (date) loadDay(date); }, [date, loadDay]);

    const submitOverride = (e) => {
        e.preventDefault();
        setSaving(true);
        axiosClient.put('/admin/attendance/update-status', { ...form, date })
            .then((res) => {
                setMsg({ type: res.data.success ? 'success' : 'danger', text: res.data.message });
                if (res.data.success) {
                    loadDay(date);
                    const modalEl = document.getElementById('markAttendanceModal');
                    window.bootstrap?.Modal.getInstance(modalEl)?.hide();
                }
            })
            .catch((err) => setMsg({ type: 'danger', text: err.response?.data?.message || 'Something went wrong' }))
            .finally(() => setSaving(false));
    };

    const ov = data?.overview || {};
    const records = data?.records || [];

    return (
        <div className="row g-4 mb-4">
            <div className="col-12"><Flash msg={msg} /></div>
            <div className="col-12">
                <div className="stat-card d-flex flex-wrap align-items-center gap-3">
                    <label className="fw-bold" htmlFor="adminDateFilter">Date:</label>
                    <input type="date" id="adminDateFilter" className="form-control w-auto" value={date} onChange={(e) => setDate(e.target.value)} />
                    <div className="ms-auto d-flex gap-4 text-center">
                        <div><div className="fs-4 fw-bold text-dark">{ov.total_artists || 0}</div><small className="text-muted text-uppercase fw-bold">Total Artists</small></div>
                        <div><div className="fs-4 fw-bold text-success">{ov.present_count || 0}</div><small className="text-muted text-uppercase fw-bold">Present</small></div>
                        <div><div className="fs-4 fw-bold text-danger">{ov.absent_count || 0}</div><small className="text-muted text-uppercase fw-bold">Absent/Leave</small></div>
                    </div>
                </div>
            </div>

            <div className="col-12">
                <div className="table-card">
                    <div className="table-header">
                        <h5>Artist Log for {date ? fmtDay(date) : ''}</h5>
                        <div>
                            <button className="btn btn-sm btn-outline-secondary fw-bold px-3 rounded-pill me-2" onClick={() => loadDay(date)}>
                                <i className="bi bi-arrow-clockwise"></i> Refresh
                            </button>
                            <button className="btn btn-sm btn-dark fw-bold px-3 rounded-pill" data-bs-toggle="modal" data-bs-target="#markAttendanceModal">
                                <i className="bi bi-plus-circle me-1"></i> Override Status
                            </button>
                        </div>
                    </div>
                    <table className="admin-table align-middle">
                        <thead>
                            <tr><th>Artist Name</th><th>Status</th><th>Current State</th><th>Total Worked</th></tr>
                        </thead>
                        <tbody>
                            {!data ? (
                                <tr><td colSpan="4" className="text-center py-5"><div className="spinner-border text-dark" role="status"></div></td></tr>
                            ) : records.length === 0 ? (
                                <tr><td colSpan="4" className="text-center text-muted py-5">No records found for this date.</td></tr>
                            ) : records.map((r) => (
                                <tr key={r._id}>
                                    <td className="fw-bold">
                                        <div className="d-flex align-items-center">
                                            <div className="bg-dark text-white rounded-circle d-flex align-items-center justify-content-center me-3 fw-bold" style={{ width: 35, height: 35 }}>
                                                {r.artist_name.charAt(0).toUpperCase()}
                                            </div>
                                            {r.artist_name}
                                        </div>
                                    </td>
                                    <td>
                                        <span className={`badge rounded-pill px-3 py-2 ${ADMIN_BADGE[r.status] || 'bg-danger text-white'}`}>{r.status}</span>
                                    </td>
                                    <td>
                                        {r.last_check_in ? <span className="text-success fw-bold"><i className="bi bi-circle-fill" style={{ fontSize: '0.6rem' }}></i> Working</span>
                                            : r.status === 'Present' || r.status === 'Half Day' ? <span className="text-warning fw-bold"><i className="bi bi-pause-circle-fill"></i> On Break / Out</span>
                                            : <span className="text-muted">-</span>}
                                    </td>
                                    <td className="fw-bold text-muted">{fmt(r.total_worked_seconds || 0)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="modal fade" id="markAttendanceModal" tabIndex="-1" aria-hidden="true">
                <div className="modal-dialog modal-dialog-centered">
                    <div className="modal-content border-0 shadow-lg rounded-4">
                        <div className="modal-header border-bottom-0 pb-0">
                            <h5 className="fw-bold">Override Attendance</h5>
                            <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                        </div>
                        <form onSubmit={submitOverride}>
                            <div className="modal-body">
                                <div className="mb-3">
                                    <label className="form-label text-muted small fw-bold text-uppercase" htmlFor="overrideArtist">Select Artist</label>
                                    <select className="form-select" id="overrideArtist" required value={form.artist_id}
                                        onChange={(e) => setForm({ ...form, artist_id: e.target.value })}>
                                        <option value="" disabled>Choose an artist...</option>
                                        {(data?.artists || []).map((a) => <option key={a._id} value={a._id}>{a.name}</option>)}
                                    </select>
                                </div>
                                <div className="mb-3">
                                    <label className="form-label text-muted small fw-bold text-uppercase" htmlFor="overrideStatus">Status</label>
                                    <select className="form-select" id="overrideStatus" required value={form.status}
                                        onChange={(e) => setForm({ ...form, status: e.target.value })}>
                                        {['Present', 'Half Day', 'Leave', 'Absent'].map((s) => <option key={s} value={s}>{s}</option>)}
                                    </select>
                                </div>
                            </div>
                            <div className="modal-footer border-top-0 pt-0">
                                <button type="button" className="btn btn-light" data-bs-dismiss="modal">Cancel</button>
                                <button type="submit" className="btn btn-dark px-4 rounded-pill" disabled={saving}>
                                    {saving ? <span className="spinner-border spinner-border-sm"></span> : 'Save Status'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
};

const Attendance = () => {
    const { user } = useAuth();
    return (
        <>
            <div className="module-title">
                <h2 className="module-heading">Attendance</h2>
                <p className="text-muted mb-0 mt-1">Manage daily attendance and work logs</p>
            </div>
            {user?.role === 'artist' ? <ArtistView /> : user?.role === 'admin' ? <AdminView /> : null}
        </>
    );
};

export default Attendance;
