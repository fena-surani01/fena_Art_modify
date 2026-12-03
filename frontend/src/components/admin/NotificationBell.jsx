import React, { useEffect, useRef, useState } from 'react';
import axiosClient from '../../api/axiosClient';

// Bell for the admin top navbar. Old app (partials/footer.ejs) polled /admin/api/notifications
// and showed each unread one as a toast; here they sit in a dropdown instead.
const POLL_MS = 15000;
const BLINK_MS = 2500;

// Colour + icon per notification type (set by backend/utils/notify.js)
const TYPES = {
    order: { color: '#198754', icon: 'bi-bag-check-fill', label: 'Order' },
    cancel: { color: '#dc3545', icon: 'bi-x-circle-fill', label: 'Cancelled' },
    stock: { color: '#dc3545', icon: 'bi-exclamation-triangle-fill', label: 'Stock' },
    return: { color: '#fd7e14', icon: 'bi-arrow-return-left', label: 'Return' },
    custom: { color: '#6f42c1', icon: 'bi-brush-fill', label: 'Custom Art' },
    review: { color: '#d39e00', icon: 'bi-star-fill', label: 'Review' },
    info: { color: '#6c757d', icon: 'bi-bell-fill', label: 'Info' }
};

// "5 min ago" style time, full date on hover
const timeAgo = (date) => {
    const sec = Math.max(0, Math.floor((Date.now() - new Date(date)) / 1000));
    if (sec < 60) return 'Just now';
    if (sec < 3600) return `${Math.floor(sec / 60)} min ago`;
    if (sec < 86400) return `${Math.floor(sec / 3600)} hr ago`;
    return new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

// Notifications saved before `type` existed: guess from the title
const typeOf = (n) => {
    if (TYPES[n.type] && n.type !== 'info') return n.type;
    const t = (n.title || '').toLowerCase();
    if (t.includes('cancel')) return 'cancel';
    if (t.includes('stock')) return 'stock';
    if (t.includes('return')) return 'return';
    if (t.includes('order')) return 'order';
    if (t.includes('custom') || t.includes('assign') || t.includes('artist')) return 'custom';
    if (t.includes('review') || t.includes('congrat')) return 'review';
    return 'info';
};

// Short two-note chime with the Web Audio API (no sound file needed).
// Browsers only allow audio after the user has clicked the page once.
let audioCtx = null;
const playChime = () => {
    try {
        audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume();
        [880, 1320].forEach((freq, i) => {
            const start = audioCtx.currentTime + i * 0.15;
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = 'sine';
            osc.frequency.value = freq;
            gain.gain.setValueAtTime(0.0001, start);
            gain.gain.exponentialRampToValueAtTime(0.25, start + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.3);
            osc.connect(gain).connect(audioCtx.destination);
            osc.start(start);
            osc.stop(start + 0.32);
        });
    } catch {
        // No audio support: the blink still shows
    }
};

const NotificationBell = () => {
    const [items, setItems] = useState([]);
    const [ringing, setRinging] = useState(false);
    const seenIds = useRef(null); // null until the first load, so old notifications don't ring

    useEffect(() => {
        let stopRing;
        const load = () => axiosClient.get('/admin/notifications')
            .then(({ data }) => {
                const list = data.notifications || [];
                const isNew = seenIds.current && list.some((n) => !seenIds.current.has(n._id));
                seenIds.current = new Set([...(seenIds.current || []), ...list.map((n) => n._id)]);
                setItems(list);
                if (isNew) {
                    playChime();
                    setRinging(true);
                    clearTimeout(stopRing);
                    stopRing = setTimeout(() => setRinging(false), BLINK_MS);
                }
            })
            .catch(() => {}); // fail silently, try again next poll

        load();
        const t = setInterval(load, POLL_MS);
        return () => { clearInterval(t); clearTimeout(stopRing); };
    }, []);

    const markRead = async (id) => {
        setItems((list) => list.filter((n) => n._id !== id));
        await axiosClient.post(`/admin/notifications/${id}/read`).catch(() => {});
    };

    const markAll = async () => {
        setItems([]);
        await axiosClient.post('/admin/notifications/read-all').catch(() => {});
    };

    return (
        <div className="dropdown">
            <button type="button" className={`icon-btn position-relative ${ringing ? 'bell-ringing' : items.length > 0 ? 'bell-reminder' : ''}`} data-bs-toggle="dropdown"
                data-bs-auto-close="outside" aria-expanded="false" aria-label="Notifications" title="Notifications">
                <i className="bi bi-bell-fill fs-5"></i>
                {items.length > 0 && (
                    <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger" style={{ fontSize: '0.65rem' }}>
                        {items.length > 99 ? '99+' : items.length}
                    </span>
                )}
            </button>
            <div className="dropdown-menu dropdown-menu-end p-0 notification-menu">
                <div className="notification-head">
                    <span className="notification-head-title">
                        Notifications
                        {items.length > 0 && <span className="notification-count">{items.length}</span>}
                    </span>
                    {items.length > 0 && (
                        <button type="button" className="notification-mark-all" onClick={markAll}>
                            <i className="bi bi-check2-all"></i> Mark all read
                        </button>
                    )}
                </div>
                <div className="notification-list">
                    {items.length === 0 ? (
                        <div className="notification-empty">
                            <i className="bi bi-bell-slash"></i>
                            <div>You're all caught up</div>
                        </div>
                    ) : items.map((n) => {
                        const { color, icon, label } = TYPES[typeOf(n)];
                        return (
                            <div key={n._id} className="notification-item" style={{ '--n-color': color }}>
                                <span className="notification-icon"><i className={`bi ${icon}`}></i></span>
                                <div className="notification-body">
                                    <div className="notification-title-row">
                                        <span className="notification-title">{n.title}</span>
                                        <span className="notification-tag">{label}</span>
                                    </div>
                                    <div className="notification-message">{n.message}</div>
                                    <div className="notification-time" title={new Date(n.createdAt).toLocaleString()}>
                                        <i className="bi bi-clock"></i> {timeAgo(n.createdAt)}
                                    </div>
                                </div>
                                <button type="button" className="notification-dismiss" onClick={() => markRead(n._id)}
                                    aria-label="Mark as read" title="Mark as read">
                                    <i className="bi bi-x-lg"></i>
                                </button>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default NotificationBell;
