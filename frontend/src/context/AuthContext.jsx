import React, { createContext, useContext, useState, useEffect } from 'react';
import axiosClient from '../api/axiosClient';
import { tokenKey, userKey } from '../api/authStorage';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(() => {
        const savedUser = localStorage.getItem(userKey());
        return savedUser ? JSON.parse(savedUser) : null;
    });
    const [token, setToken] = useState(() => localStorage.getItem(tokenKey()) || null);
    const [loading, setLoading] = useState(true);

    // Verify token on initial load
    useEffect(() => {
        const verifyAuth = async () => {
            const savedToken = localStorage.getItem(tokenKey());
            if (savedToken) {
                try {
                    const response = await axiosClient.get('/auth/me');
                    if (response.data.success) {
                        setUser(response.data.user);
                        localStorage.setItem(userKey(), JSON.stringify(response.data.user));
                    }
                } catch (err) {
                    console.warn('Session expired or invalid token:', err.message);
                    logout();
                }
            }
            setLoading(false);
        };
        verifyAuth();
    }, []);

    // Login for every portal: role is 'customer' (shop) or 'admin' / 'artist' (admin panel)
    const login = async (email, password, role = 'customer') => {
        try {
            const response = await axiosClient.post('/auth/login', { email, password, role });
            if (response.data.success) {
                const { token: newToken, user: newUser } = response.data;
                setToken(newToken);
                setUser(newUser);
                localStorage.setItem(tokenKey(), newToken);
                localStorage.setItem(userKey(), JSON.stringify(newUser));
                return { success: true, user: newUser };
            }
            return { success: false, message: response.data.message || 'Login failed' };
        } catch (error) {
            const msg = error.response?.data?.message || 'Invalid email or password';
            return { success: false, message: msg };
        }
    };

    // Customer Registration
    const register = async (userData) => {
        try {
            const response = await axiosClient.post('/auth/register', userData);
            if (response.data.success) {
                // Registration does not sign in; the user goes to /login next
                return { success: true, message: response.data.message };
            }
            return { success: false, message: response.data.message || 'Registration failed' };
        } catch (error) {
            const msg = error.response?.data?.message || 'Registration failed. Please check your details.';
            return { success: false, message: msg };
        }
    };

    // Logout
    const logout = async () => {
        try {
            if (token) {
                await axiosClient.post('/auth/logout');
            }
        } catch (err) {
            // Ignore error on logout
        } finally {
            setUser(null);
            setToken(null);
            localStorage.removeItem(tokenKey());
            localStorage.removeItem(userKey());
        }
    };

    const value = {
        user,
        token,
        loading,
        isAuthenticated: !!user,
        role: user?.role || 'guest',
        login,
        register,
        logout
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
