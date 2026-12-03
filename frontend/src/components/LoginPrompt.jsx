import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { loginMessageFor } from '../utils/askLogin';
import './LoginPrompt.css';

// Bottom-right card for guests: shows once per visit a few seconds after landing,
// and again whenever an action needs an account (utils/askLogin.js → 'login:required' event).
const DISMISS_KEY = 'fenaria_login_prompt_dismissed';
const WELCOME = 'Login to add art to your bag, place orders and request custom artwork.';

const isDismissed = () => {
    try { return sessionStorage.getItem(DISMISS_KEY) === '1'; } catch { return false; }
};

const LoginPrompt = () => {
    const { user, loading } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [prompt, setPrompt] = useState(null); // { message, required }

    // Welcome prompt, once per browser session
    useEffect(() => {
        if (loading || user || isDismissed()) return undefined;
        const t = setTimeout(() => setPrompt((p) => p || { message: WELCOME, required: false }), 2500);
        return () => clearTimeout(t);
    }, [loading, user]);

    // Action that needs login → always show, even if "Not Now" was clicked before
    useEffect(() => {
        const onRequired = (e) => setPrompt({ message: e.detail?.message || WELCOME, required: true, from: e.detail?.from });
        window.addEventListener('login:required', onRequired);
        return () => window.removeEventListener('login:required', onRequired);
    }, []);

    // Guests clicking any link to a login-only page (navbar, footer, buttons…) get this card instead of the login page.
    // Capture phase on document runs before React Router's own click handling.
    useEffect(() => {
        if (loading || user) return undefined;
        const onClick = (e) => {
            const link = e.target.closest?.('a[href]');
            if (!link || link.target === '_blank' || link.origin !== window.location.origin) return;
            const message = loginMessageFor(link.pathname);
            if (!message) return;
            e.preventDefault();
            e.stopPropagation();
            setPrompt({ message, required: true, from: link.pathname });
        };
        document.addEventListener('click', onClick, true);
        return () => document.removeEventListener('click', onClick, true);
    }, [loading, user]);

    if (user || !prompt) return null;

    const notNow = () => {
        try { sessionStorage.setItem(DISMISS_KEY, '1'); } catch { /* storage blocked: just hide */ }
        setPrompt(null);
    };

    const loginNow = () => {
        setPrompt(null);
        // come back after login: to the page they tried to open, else this one
        navigate('/login', { state: { from: prompt.from ? { pathname: prompt.from } : location } });
    };

    return (
        <div className={`login-prompt ${prompt.required ? 'login-prompt-required' : ''}`} role="dialog" aria-labelledby="login-prompt-title">
            <div className="login-prompt-top">
                <span className="login-prompt-brand">Fenaria ☘︎</span>
                <button type="button" className="login-prompt-close" onClick={notNow} aria-label="Close">
                    <i className="bi bi-x-lg"></i>
                </button>
            </div>

            <h6 className="login-prompt-title" id="login-prompt-title">
                {prompt.required && <i className="bi bi-lock-fill me-2"></i>}
                {prompt.required ? 'Sign in to continue' : 'Sign in for the full experience'}
            </h6>
            <p className="login-prompt-text">{prompt.message}</p>

            <button type="button" className="login-prompt-primary" onClick={loginNow}>
                Login Now <i className="bi bi-arrow-right ms-1"></i>
            </button>
            <div className="login-prompt-bottom">
                <button type="button" className="login-prompt-link" onClick={notNow}>Not now</button>
                <span className="login-prompt-dot">·</span>
                <Link to="/register" className="login-prompt-link" onClick={() => setPrompt(null)}>Create account</Link>
            </div>
        </div>
    );
};

export default LoginPrompt;
