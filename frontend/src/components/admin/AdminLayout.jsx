import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import axiosClient from '../../api/axiosClient';
import NotificationBell from './NotificationBell';
import AttendanceBadge from './AttendanceBadge';
import '../../pages/admin/Admin.css';

// Ported from Art/admin/views/partials/{header,sidebar,footer}.ejs
// Dropdown menu: `id` is the Bootstrap collapse target, `links` are its submenu pages
const MenuGroup = ({ id, icon, label, links, badge }) => {
    const { pathname } = useLocation();
    const open = links.some((l) => pathname.startsWith(l.to));

    return (
        <>
            <a className={`sidebar-link sidebar-parent ${open ? '' : 'collapsed'}`}
                data-bs-toggle="collapse" href={`#${id}`} role="button" aria-expanded={open}>
                <span className="text-nowrap">
                    <i className={`bi ${icon}`}></i> {label}
                    {badge ? <span className="badge bg-danger rounded-pill ms-1" style={{ fontSize: '0.68rem' }}>{badge}</span> : null}
                </span>
                <i className="bi bi-chevron-down menu-arrow"></i>
            </a>
            <div className={`collapse submenu ${open ? 'show' : ''}`} id={id} data-bs-parent="#adminSidebar">
                {links.map((l) => (
                    <NavLink key={l.to} to={l.to}><i className="bi bi-circle"></i> {l.label}</NavLink>
                ))}
            </div>
        </>
    );
};

// Sidebar "new item" badges (old sidebar.ejs polled every 5s; 30s here). key -> check-new endpoint
const BADGE_URLS = {
    orders: '/admin/orders/check-new',
    returns: '/admin/returns/check-new',
    custom: '/admin/custom-requests/check-new',
    reviews: '/admin/reviews/check-new'
};
const POLL_MS = 30000;

// Admin only. Missing endpoints (404 / not ported yet) just leave their badge empty.
const useSidebarBadges = (enabled, pathname) => {
    const [badges, setBadges] = useState({});

    useEffect(() => {
        if (!enabled) return undefined;
        const poll = () => {
            Object.entries(BADGE_URLS).forEach(([key, url]) => {
                axiosClient.get(url)
                    .then((res) => setBadges((b) => ({ ...b, [key]: res.data.new_count ?? res.data.count ?? 0 })))
                    .catch(() => {});
            });
            // Old sidebar showed a permanent "N Out" badge on Art for out-of-stock items
            axiosClient.get('/admin/dashboard/stats')
                .then((res) => setBadges((b) => ({ ...b, artOut: res.data.stats?.outOfStock || 0 })))
                .catch(() => {});
        };
        poll();
        const t = setInterval(poll, POLL_MS);
        return () => clearInterval(t);
    }, [enabled, pathname]); // re-poll on navigation so a visited page's badge clears

    return badges;
};

const Heading = ({ children }) => (
    <h6 className="sidebar-heading px-3 mt-4 mb-2 text-muted text-uppercase fw-bold">{children}</h6>
);

const AdminLayout = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const isAdmin = user?.role === 'admin';
    const badges = useSidebarBadges(isAdmin, useLocation().pathname);

    const handleLogout = async () => {
        await logout();
        navigate('/admin/login', { replace: true });
    };

    return (
        <div className="admin-page">
            <div className="top-navbar">
                <div className="d-flex align-items-center">
                    <i className="bi bi-list mobile-menu-toggle" onClick={() => setSidebarOpen(!sidebarOpen)}></i>
                    <div className="logo">Fenaria ☘︎˖</div>
                </div>

                <div className="nav-icons d-flex align-items-center gap-3">
                    {user?.role === 'artist' && <AttendanceBadge />}
                    <NotificationBell />
                    <NavLink to="/admin/profile" className="d-flex align-items-center text-white text-decoration-none" style={{ gap: '8px' }} title="View Profile">
                        <div className="fw-bold fs-6 nav-user-name">{user?.name || 'User'}</div>
                        <i className="bi bi-person-circle fs-5"></i>
                    </NavLink>
                    <button type="button" className="icon-btn" onClick={handleLogout} title="Logout" aria-label="Logout">
                        <i className="bi bi-box-arrow-right fs-5"></i>
                    </button>
                </div>
            </div>

            <div className={`sidebar ${sidebarOpen ? 'show' : ''}`} id="adminSidebar"
                // Mobile: close after picking a page, but not when opening a dropdown
                onClick={(e) => { if (!e.target.closest('[data-bs-toggle]')) setSidebarOpen(false); }}>
                <h6 className="sidebar-heading px-3 mt-3 mb-2 text-muted text-uppercase fw-bold">Main</h6>
                <NavLink to="/admin/dashboard" className="sidebar-link">
                    <i className="bi bi-speedometer2"></i> Dashboard
                </NavLink>

                {isAdmin && <Heading>People Management</Heading>}
                <NavLink to="/admin/attendance" className="sidebar-link">
                    <span><i className="bi bi-calendar-check"></i> Attendance</span>
                </NavLink>

                {isAdmin && (
                    <>
                        <MenuGroup id="artistMenu" icon="bi-person-badge" label="Artist" links={[
                            { to: '/admin/artist/add', label: 'Add Artist' },
                            { to: '/admin/artist/view', label: 'View Artist' }
                        ]} />

                        <Heading>Art Management</Heading>
                        <MenuGroup id="imageMenu" icon="bi-images" label="Art Images" links={[
                            { to: '/admin/art-image/add', label: 'Add Images' },
                            { to: '/admin/art-image/view', label: 'View Images' }
                        ]} />
                        <MenuGroup id="artMenu" icon="bi-palette" label="Art" badge={badges.artOut ? `${badges.artOut} Out` : 0} links={[
                            { to: '/admin/art/add', label: 'Add Art' },
                            { to: '/admin/art/view', label: 'View Art' }
                        ]} />

                        <Heading>Orders &amp; Requests</Heading>
                        <MenuGroup id="orderMenu" icon="bi-bag-check" label="Orders" badge={badges.orders} links={[
                            { to: '/admin/orders/view', label: 'View Orders' }
                        ]} />
                        <MenuGroup id="returnMenu" icon="bi-arrow-return-left" label="Return Orders" badge={badges.returns} links={[
                            { to: '/admin/returns/view', label: 'View Returns' }
                        ]} />
                    </>
                )}

                <MenuGroup id="customReqMenu" icon="bi-brush" label="Custom Art" badge={badges.custom} links={[
                    { to: '/admin/custom-requests/view', label: 'View Requests' }
                ]} />

                {isAdmin && (
                    <>
                        <MenuGroup id="reviewMenu" icon="bi-star" label="Reviews" badge={badges.reviews} links={[
                            { to: '/admin/reviews/view', label: 'View Reviews' }
                        ]} />

                        <Heading>Location Management</Heading>
                        <MenuGroup id="locationMenu" icon="bi-geo-alt" label="Locations" links={[
                            { to: '/admin/locations/states', label: 'Manage States' },
                            { to: '/admin/locations/cities', label: 'Manage Cities' }
                        ]} />
                    </>
                )}

                <Heading>Account</Heading>
                <NavLink to="/admin/profile" className="sidebar-link">
                    <span><i className="bi bi-person"></i> Profile</span>
                </NavLink>
            </div>

            <main className="main-content">
                <Outlet />
            </main>

            <div className="admin-footer">© 2026 Fenaria Admin Panel</div>
        </div>
    );
};

export default AdminLayout;
