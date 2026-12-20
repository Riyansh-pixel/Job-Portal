import React, { useState } from 'react';
import axios from 'axios';
import { useAuth } from './AuthContext';

const API_BASE_URL = 'https://job-portal-qlzj.onrender.com/api';

export default function AuthModal({ isOpen, onClose }) {
    const [isLogin, setIsLogin] = useState(true);
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        degree: '',
        branch: '',
        cgpa: '',
        passingYear: ''
    });
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();

    if (!isOpen) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setLoading(true);

        const endpoint = isLogin
            ? `${API_BASE_URL}/auth/login`
            : `${API_BASE_URL}/auth/register`;

        const payload = isLogin
            ? { email: formData.email, password: formData.password }
            : {
                name: formData.name,
                email: formData.email,
                password: formData.password,
                degree: formData.degree,
                branch: formData.branch,
                cgpa: Number(formData.cgpa),
                passingYear: Number(formData.passingYear)
              };

        try {
            const res = await axios.post(endpoint, payload);
            if (res.data?.token) {
                login(res.data.token, res.data.user);
                onClose();
                setFormData({
                    name: '',
                    email: '',
                    password: '',
                    degree: '',
                    branch: '',
                    cgpa: '',
                    passingYear: ''
                });
            } else {
                setError('Authentication response missing token');
            }
        } catch (err) {
            setError(err.response?.data?.message || 'Authentication failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={modalStyles.overlay}>
            <div style={modalStyles.card}>
                <div style={modalStyles.header}>
                    <h3>{isLogin ? 'Login to CareerHub' : 'Create an Account'}</h3>
                    <button style={modalStyles.closeBtn} onClick={onClose}>✕</button>
                </div>

                {error && <div style={modalStyles.error}>{error}</div>}

                <form onSubmit={handleSubmit} style={modalStyles.form}>
                    {!isLogin && (
                        <input
                            type="text"
                            placeholder="Full Name"
                            required
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            style={modalStyles.input}
                        />
                    )}
                    <input
                        type="email"
                        placeholder="Email Address"
                        required
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        style={modalStyles.input}
                    />
                    <input
                        type="password"
                        placeholder="Password"
                        required
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        style={modalStyles.input}
                    />
                    {!isLogin && (
                        <div style={modalStyles.grid}>
                            <input
                                type="text"
                                placeholder="Degree (e.g. B.Tech)"
                                required
                                value={formData.degree}
                                onChange={(e) => setFormData({ ...formData, degree: e.target.value })}
                                style={modalStyles.input}
                            />
                            <input
                                type="text"
                                placeholder="Branch (e.g. CSE)"
                                required
                                value={formData.branch}
                                onChange={(e) => setFormData({ ...formData, branch: e.target.value })}
                                style={modalStyles.input}
                            />
                            <input
                                type="number"
                                step="0.1"
                                min="0"
                                max="10"
                                placeholder="CGPA (e.g. 8.5)"
                                required
                                value={formData.cgpa}
                                onChange={(e) => setFormData({ ...formData, cgpa: e.target.value })}
                                style={modalStyles.input}
                            />
                            <input
                                type="number"
                                min="2000"
                                max="2100"
                                placeholder="Passing Year"
                                required
                                value={formData.passingYear}
                                onChange={(e) => setFormData({ ...formData, passingYear: e.target.value })}
                                style={modalStyles.input}
                            />
                        </div>
                    )}

                    <button type="submit" disabled={loading} style={modalStyles.submitBtn}>
                        {loading ? 'Please wait...' : isLogin ? 'Sign In' : 'Register'}
                    </button>
                </form>

                <p style={modalStyles.switchText}>
                    {isLogin ? "Don't have an account? " : 'Already have an account? '}
                    <span
                        style={modalStyles.switchLink}
                        onClick={() => { setIsLogin(!isLogin); setError(null); }}
                    >
                        {isLogin ? 'Register here' : 'Login here'}
                    </span>
                </p>
            </div>
        </div>
    );
}

const modalStyles = {
    overlay: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(15, 23, 42, 0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1100 },
    card: { backgroundColor: '#fff', borderRadius: '12px', width: '90%', maxWidth: '450px', padding: '24px', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)' },
    header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' },
    closeBtn: { background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer', color: '#64748b' },
    error: { backgroundColor: '#fef2f2', color: '#991b1b', border: '1px solid #fecaca', padding: '10px', borderRadius: '6px', marginBottom: '12px', fontSize: '13px' },
    form: { display: 'flex', flexDirection: 'column', gap: '12px' },
    grid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' },
    input: { padding: '10px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px', width: '100%', boxSizing: 'border-box' },
    submitBtn: { padding: '10px', backgroundColor: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', marginTop: '8px' },
    switchText: { marginTop: '16px', textAlign: 'center', fontSize: '14px', color: '#64748b' },
    switchLink: { color: '#2563eb', fontWeight: 'bold', cursor: 'pointer' }
};