import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DialogProvider } from './components/DialogProvider';
import askLogin, { loginMessageFor } from './utils/askLogin';
import Login from './pages/customer/Login';
import Register from './pages/customer/Register';
import Home from './pages/customer/Home';
import CustomerLayout from './components/CustomerLayout';
import CustomArt from './pages/customer/CustomArt';
import Artists from './pages/customer/Artists';
import HappyCustomers from './pages/customer/HappyCustomers';
import CustomerOrders from './pages/customer/Orders';
import ArtDetails from './pages/customer/ArtDetails';
import Cart from './pages/customer/Cart';
import Checkout from './pages/customer/Checkout';
import CheckoutSuccess from './pages/customer/CheckoutSuccess';
import AdminLayout from './components/admin/AdminLayout';
import Dashboard from './pages/admin/Dashboard';
import AddArtist from './pages/admin/artist/AddArtist';
import EditArtist from './pages/admin/artist/EditArtist';
import ViewArtist from './pages/admin/artist/ViewArtist';
import Profile from './pages/admin/Profile';
import Orders from './pages/admin/Orders';
import Returns from './pages/admin/Returns';
import Reviews from './pages/admin/Reviews';
import Attendance from './pages/admin/Attendance';
import CustomRequests from './pages/admin/CustomRequests';
import States from './pages/admin/States';
import Cities from './pages/admin/Cities';
import AddArt from './pages/admin/art/AddArt';
import EditArt from './pages/admin/art/EditArt';
import ViewArt from './pages/admin/art/ViewArt';
import AddArtImage from './pages/admin/artImage/AddArtImage';
import EditArtImage from './pages/admin/artImage/EditArtImage';
import ViewArtImage from './pages/admin/artImage/ViewArtImage';

// Only signed-in users with one of `roles` see the page; everyone else goes to `loginPath`
const RequireAuth = ({ roles, loginPath, children }) => {
    const { user, loading } = useAuth();
    const location = useLocation();
    // Wait for /auth/me so a stale or invalid token in localStorage can't show the page
    if (loading) return null;
    return user && roles.includes(user.role)
        ? children
        : <Navigate to={loginPath} state={{ from: location }} replace />;
};

// Login-only shop pages. A guest who opens one (e.g. types /orders) lands on Home with the login card,
// same as clicking the link; "Login Now" then brings them to the page they wanted.
const GuestToHome = () => {
    const { pathname } = useLocation();
    // setTimeout: on a fresh page load the LoginPrompt listener registers after this effect
    useEffect(() => {
        const t = setTimeout(() => askLogin(loginMessageFor(pathname) || 'Please login to continue.', pathname));
        return () => clearTimeout(t);
    }, [pathname]);
    return <Navigate to="/" replace />;
};

const CustomerOnly = () => {
    const { user, loading } = useAuth();
    if (loading) return null;
    return user?.role === 'customer' ? <Outlet /> : <GuestToHome />;
};

function App() {
    return (
        <AuthProvider>
            <DialogProvider>
            <BrowserRouter>
                <Routes>
                    {/* Customer Routes */}
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route element={<CustomerLayout />}>
                        {/* Open to guests: browse freely, LoginPrompt invites them to log in */}
                        <Route path="/" element={<Home />} />
                        <Route path="/artists" element={<Artists />} />
                        <Route path="/happy-customers" element={<HappyCustomers />} />
                        <Route path="/art/:id" element={<ArtDetails />} />

                        {/* Need a customer account: guests go to /login and come back here after */}
                        <Route element={<CustomerOnly />}>
                            <Route path="/custom-art" element={<CustomArt />} />
                            <Route path="/orders" element={<CustomerOrders />} />
                            <Route path="/cart" element={<Cart />} />
                            <Route path="/checkout" element={<Checkout />} />
                            <Route path="/checkout/success" element={<CheckoutSuccess />} />
                        </Route>
                    </Route>

                    {/* Admin Routes (admin + artist) */}
                    <Route path="/admin/login" element={<Login admin />} />
                    <Route path="/admin" element={<RequireAuth roles={['admin', 'artist']} loginPath="/admin/login"><AdminLayout /></RequireAuth>}>
                        <Route path="dashboard" element={<Dashboard />} />
                        <Route path="artist/add" element={<AddArtist />} />
                        <Route path="artist/view" element={<ViewArtist />} />
                        <Route path="artist/edit/:id" element={<EditArtist />} />
                        <Route path="profile" element={<Profile />} />
                        <Route path="orders/view" element={<Orders />} />
                        <Route path="returns/view" element={<Returns />} />
                        <Route path="reviews/view" element={<Reviews />} />
                        <Route path="attendance" element={<Attendance />} />
                        <Route path="custom-requests/view" element={<CustomRequests />} />
                        <Route path="locations/states" element={<States />} />
                        <Route path="locations/cities" element={<Cities />} />
                        <Route path="art/add" element={<AddArt />} />
                        <Route path="art/view" element={<ViewArt />} />
                        <Route path="art/edit/:id" element={<EditArt />} />
                        <Route path="art-image/add" element={<AddArtImage />} />
                        <Route path="art-image/view" element={<ViewArtImage />} />
                        <Route path="art-image/edit/:id" element={<EditArtImage />} />
                        {/* Pages not ported yet land on the dashboard */}
                        <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
                        <Route index element={<Navigate to="/admin/dashboard" replace />} />
                    </Route>

                    {/* Catch-all */}
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </BrowserRouter>
            </DialogProvider>
        </AuthProvider>
    );
}

export default App;
