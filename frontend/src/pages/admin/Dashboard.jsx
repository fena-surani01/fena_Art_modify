import React, { useCallback, useEffect, useRef, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import './Dashboard.css';

// Ported from Art/admin/views/dashboard.ejs + public/js/dashboard.js

const FILTERS = [
    { value: 'today', label: 'Today' },
    { value: 'week', label: 'Last 7 Days' },
    { value: 'month', label: 'This Month' },
    { value: 'all', label: 'All Time' }
];

// Chart.js is not an npm dep: load the UMD build from the CDN once and share the promise
const CHART_JS_URL = 'https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js';
let chartJsPromise = null;
const loadChartJs = () => {
    if (window.Chart) return Promise.resolve(window.Chart);
    if (!chartJsPromise) {
        chartJsPromise = new Promise((resolve, reject) => {
            const s = document.createElement('script');
            s.src = CHART_JS_URL;
            s.async = true;
            s.onload = () => resolve(window.Chart);
            s.onerror = () => { chartJsPromise = null; s.remove(); reject(new Error('Chart.js failed to load')); };
            document.head.appendChild(s);
        });
    }
    return chartJsPromise;
};

const n = (v) => Number(v) || 0;

// Big KPI card: icon strip on the left, label + value on the right
const KpiCard = ({ icon, top, title, value }) => (
    <div className="col-md-3">
        <div className="card dash-card h-100 p-0">
            <div className="d-flex h-100">
                <div className="dash-kpi-side d-flex align-items-center justify-content-center p-3">
                    <i className={`bi ${icon}`}></i>
                </div>
                <div className="p-3 d-flex flex-column justify-content-center bg-white" style={{ width: '75%' }}>
                    <p className="dash-label mb-1">{top}</p>
                    <p className="fw-bold mb-2" style={{ fontSize: '1.05rem', lineHeight: 1.1 }}>{title}</p>
                    <h2 className="dash-value mt-auto">{n(value)}</h2>
                </div>
            </div>
        </div>
    </div>
);

// Small tinted tile used in the Live Activity cards. tone: bootstrap text colour or hex; rgb: tint
const LiveTile = ({ label, value, tone, rgb, col = 'col-6', big = false }) => {
    const hex = tone?.startsWith('#');
    const text = { className: hex ? '' : `text-${tone || 'dark'}`, style: hex ? { color: tone } : undefined };
    return (
        <div className={col}>
            <div className={`${big ? 'p-3' : 'p-2'} rounded border ${rgb ? '' : 'bg-light'}`}
                style={rgb ? { backgroundColor: `rgba(${rgb}, 0.05)`, borderColor: `rgba(${rgb}, 0.2)` } : undefined}>
                <div className={`dash-mini-label ${big ? 'mb-1' : ''} ${tone ? text.className : 'text-muted'}`} style={text.style}>{label}</div>
                <div className={`fw-bold ${big ? 'fs-5' : 'fs-6'} ${text.className}`} style={text.style}>{n(value)}</div>
            </div>
        </div>
    );
};

const LiveCard = ({ icon, title, accent, badge, children }) => (
    <div className="col-md-4">
        <div className="card dash-card h-100 p-3" style={{ borderTop: `4px solid ${accent}` }}>
            <div className="d-flex align-items-center mb-3">
                <div className="dash-icon-box me-3" style={{ width: 36, height: 36, color: accent }}><i className={`bi ${icon} fs-5`}></i></div>
                <h6 className="fw-bold mb-0 text-dark">
                    {title}
                    {badge && <span className="badge bg-secondary ms-1" style={{ fontSize: '0.6rem' }}>{badge}</span>}
                </h6>
            </div>
            {children}
        </div>
    </div>
);

const Tile = ({ label, value }) => (
    <div className="col-6">
        <div className="p-3 rounded dash-tile">
            <p className="dash-label mb-1">{label}</p>
            <h4 className="mb-0 fw-bold">{n(value)}</h4>
        </div>
    </div>
);

const Line = ({ label, value }) => (
    <div className="col-12 mt-2">
        <div className="d-flex justify-content-between align-items-center pb-2 border-bottom">
            <span className="text-muted fw-bold" style={{ fontSize: '0.85rem' }}>{label}</span>
            <span className="fw-bold">{n(value)}</span>
        </div>
    </div>
);

const ArtistDashboard = ({ stats }) => {
    const cr = stats.customRequests || {};
    return (
        <>
            <h5 className="dash-section">Workspace Metrics</h5>
            <div className="row g-4 mb-4">
                <KpiCard icon="bi-brush" top="Total" title="Assigned" value={cr.total_assigned} />
                <KpiCard icon="bi-hourglass-split" top="Pending" title="Action" value={cr.pending_requests} />
                <KpiCard icon="bi-palette" top="Currently" title="Working On" value={cr.working_requests} />
                <KpiCard icon="bi-check-all" top="Requests" title="Completed" value={cr.completed_requests} />
            </div>

            <h5 className="dash-section mt-3">Platform Feedback</h5>
            <div className="row g-4 mb-4">
                <div className="col-md-4">
                    <div className="card dash-card h-100 p-3">
                        <div className="d-flex justify-content-between align-items-center">
                            <div>
                                <p className="dash-label mb-1">Total Artwork Reviews</p>
                                <h2 className="dash-value mb-0">{n(stats.reviews?.count)}</h2>
                            </div>
                            <div className="dash-icon-box"><i className="bi bi-star-fill"></i></div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
};

const AdminDashboard = ({ stats, canvasRef }) => {
    const a = stats.artistLive || {};
    const u = stats.userLive || {};
    const o = stats.orders || {};
    const cr = stats.customRequests || {};
    return (
        <>
            <h5 className="dash-section">Live Activity</h5>
            <div className="row g-4 mb-4">
                <LiveCard icon="bi-person-badge" title="Artist Activity" accent="#212529">
                    <div className="row g-2 text-center small">
                        <LiveTile label="Total" value={a.total} />
                        <LiveTile label="Logged In" value={a.online} tone="success" rgb="16, 185, 129" />
                        <LiveTile label="Present" value={a.present} tone="dark" rgb="33, 37, 41" />
                        <LiveTile label="On Break" value={a.on_break} tone="warning" rgb="255, 193, 7" />
                        <LiveTile label="Full Leave" value={a.full_leave} tone="danger" rgb="220, 53, 69" />
                        <LiveTile label="Half Leave" value={a.half_leave} tone="#fd7e14" rgb="253, 126, 20" />
                    </div>
                </LiveCard>

                {/* Placeholder exactly like the old dashboard: no employee module yet */}
                <LiveCard icon="bi-briefcase" title="Employee Activity" accent="#6c757d" badge="Coming Soon">
                    <div className="row g-2 text-center small opacity-50">
                        {['Total', 'Logged In', 'Present', 'On Break', 'Full Leave', 'Half Leave'].map((l) => (
                            <LiveTile key={l} label={l} value={0} />
                        ))}
                    </div>
                </LiveCard>

                <LiveCard icon="bi-people" title="User Activity" accent="#10b981">
                    <div className="row g-2 text-center small">
                        <LiveTile col="col-12" big label="Total Registered" value={u.total} />
                        <LiveTile col="col-12" big label="Logged In" value={u.online} tone="success" rgb="16, 185, 129" />
                    </div>
                </LiveCard>
            </div>

            <h5 className="dash-section">Key Performance Indicators</h5>
            <div className="row g-4 mb-4">
                <KpiCard icon="bi-images" top="Total" title="Artworks" value={stats.totalArts?.count} />
            </div>

            <div className="row g-4 mb-4">
                <div className="col-lg-6">
                    <h5 className="dash-section mt-2">Fulfillment Operations</h5>
                    <div className="card dash-card p-4 h-100">
                        <h6 className="fw-bold mb-3" style={{ fontSize: '0.95rem' }}>Standard Store Orders</h6>
                        <div className="row g-3 mb-4">
                            <Tile label="Total" value={o.total_orders} />
                            <Tile label="Pending" value={o.pending_orders} />
                            <Line label="Delivered Successfully" value={o.delivered_orders} />
                        </div>
                        <h6 className="fw-bold mb-3" style={{ fontSize: '0.95rem' }}>Custom Artwork Requests</h6>
                        <div className="row g-3">
                            <Tile label="Total" value={cr.total_requests} />
                            <Tile label="Pending" value={cr.pending_requests} />
                            <Line label="Completed Requests" value={cr.completed_requests} />
                        </div>
                    </div>
                </div>

                <div className="col-lg-6">
                    <h5 className="dash-section mt-2">Activity Overview</h5>
                    <div className="card dash-card p-4 mb-4">
                        <canvas ref={canvasRef} height="150" aria-label="Activity breakdown chart" role="img"></canvas>
                    </div>
                    <div className="card dash-card p-3">
                        <div className="d-flex justify-content-between align-items-center">
                            <div className="d-flex align-items-center gap-3">
                                <div className="dash-icon-box m-0"><i className="bi bi-star"></i></div>
                                <span className="fw-bold text-muted text-uppercase" style={{ fontSize: '0.85rem' }}>Total Store Reviews</span>
                            </div>
                            <h3 className="mb-0 fw-bold">{n(stats.reviews?.count)}</h3>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
};

const Dashboard = () => {
    const { user } = useAuth();
    const isArtist = user?.role === 'artist';
    const [filter, setFilter] = useState('today');
    const [stats, setStats] = useState(null);
    const [error, setError] = useState('');
    const [syncing, setSyncing] = useState(true); // true until the first load finishes
    const canvasRef = useRef(null);
    const chartRef = useRef(null);
    const reqId = useRef(0);

    const loadStats = useCallback((f) => {
        const id = ++reqId.current; // ignore stale responses when the filter changes quickly
        const mine = () => id === reqId.current;
        return axiosClient.get('/admin/dashboard/stats', { params: { filter: f } })
            .then((res) => { if (mine()) { setStats(res.data.stats); setError(''); } })
            .catch(() => { if (mine()) setError('Could not load dashboard stats.'); })
            .finally(() => { if (mine()) setSyncing(false); });
    }, []);

    useEffect(() => { loadStats(filter); }, [filter, loadStats]);

    // Admin activity chart: rebuilt on every stats change, destroyed on unmount
    useEffect(() => {
        if (isArtist || !stats?.orders) return undefined;
        let cancelled = false;
        loadChartJs().then((Chart) => {
            if (cancelled || !canvasRef.current) return;
            chartRef.current?.destroy();
            chartRef.current = new Chart(canvasRef.current, {
                type: 'bar',
                data: {
                    labels: ['Pending Orders', 'Delivered Orders', 'Pending Art Req', 'Completed Art Req'],
                    datasets: [{
                        label: 'Activity Breakdown',
                        data: [
                            n(stats.orders.pending_orders),
                            n(stats.orders.delivered_orders),
                            n(stats.customRequests?.pending_requests),
                            n(stats.customRequests?.completed_requests)
                        ],
                        backgroundColor: ['rgba(33,37,41,0.8)', 'rgba(33,37,41,0.6)', 'rgba(33,37,41,0.4)', 'rgba(33,37,41,0.2)'],
                        borderColor: 'rgba(33,37,41,1)',
                        borderWidth: 1,
                        borderRadius: 5
                    }]
                },
                options: { responsive: true, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } }
            });
        }).catch((err) => console.error(err));
        return () => {
            cancelled = true;
            chartRef.current?.destroy();
            chartRef.current = null;
        };
    }, [stats, isArtist]);

    return (
        <>
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4 pb-3 border-bottom">
                <div>
                    <h2 className="fw-bold mb-0">Analytics Dashboard</h2>
                    <p className="text-muted mt-1 mb-0 fs-6">
                        {isArtist ? `Artist Portal - ${user?.name || ''}` : 'Administrative Overview'}
                    </p>
                </div>
                <div className="d-flex gap-2 align-items-center">
                    <select className="form-select border" style={{ width: 200 }} aria-label="Date filter"
                        value={filter} onChange={(e) => { setSyncing(true); setFilter(e.target.value); }}>
                        {FILTERS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                    </select>
                    <button className="btn btn-dark" onClick={() => { setSyncing(true); loadStats(filter); }} disabled={syncing}>
                        <i className={`bi bi-arrow-clockwise me-1 ${syncing ? 'dash-spin' : ''}`}></i> Sync
                    </button>
                </div>
            </div>

            {error && <p className="text-danger">{error}</p>}
            {!stats ? (
                !error && <div className="text-center py-5"><div className="spinner-border text-dark" role="status"></div></div>
            ) : isArtist ? (
                <ArtistDashboard stats={stats} />
            ) : (
                <AdminDashboard stats={stats} canvasRef={canvasRef} />
            )}
        </>
    );
};

export default Dashboard;
