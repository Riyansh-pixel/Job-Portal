import React from 'react';
import { AuthProvider } from './AuthContext';
import JobDashboard from './JobDashboard';

export default function App() {
    return (
        <AuthProvider>
            <JobDashboard />
        </AuthProvider>
    );
}