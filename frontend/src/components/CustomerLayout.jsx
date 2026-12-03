import React from 'react';
import { Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Navbar from './Navbar';
import Footer from './Footer';
import SupportChat from './SupportChat';
import ReviewPrompt from './ReviewPrompt';
import LoginPrompt from './LoginPrompt';
import '../pages/customer/Home.css';

// Shared shell for every customer page (old EJS pages included navbar + footer partials).
// Guests can browse; support panel shows for everyone (its chat asks guests to log in), review popup is customers only.
const CustomerLayout = () => {
    const { user } = useAuth();
    const isCustomer = user?.role === 'customer';
    return (
        <div className="home-page">
            <Navbar />
            <Outlet />
            <Footer />
            <SupportChat />
            {isCustomer && <ReviewPrompt />}
            <LoginPrompt />
        </div>
    );
};

export default CustomerLayout;
