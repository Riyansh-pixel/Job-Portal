import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(localStorage.getItem('token') || null);

    useEffect(() => {
        if (token) {
            try {
                // Decode payload from JWT token
                const payload = JSON.parse(atob(token.split('.')[1]));
                const userObj = payload.user || payload;
                setUser({
                    id: userObj.id || userObj._id,
                    email: userObj.email,
                    name: userObj.name,
                    role: userObj.role
                });
            } catch (e) {
                console.error('Invalid token, clearing session');
                logout();
            }
        } else {
            setUser(null);
        }
    }, [token]);

    const login = (newToken, userData) => {
        localStorage.setItem('token', newToken);
        setToken(newToken);
        if (userData) setUser(userData);
    };

    const logout = () => {
        localStorage.removeItem('token');
        setToken(null);
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, token, login, logout, isAuthenticated: !!token }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);