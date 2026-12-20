require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

const app = express();

// Database Connection
connectDB();

// Body Parser & CORS Middleware
app.use(cors({
    origin: true,
    credentials: true
}));
app.use(express.json());

// Routes Registration
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/external', require('./routes/externalApiRoutes'));
app.use('/api/opportunities', require('./routes/opportunityRoutes'));


// Health check route
app.get('/health', (req, res) => {
    res.json({ status: 'OK' });
});

// Fallback 404 Handler for undefined routes
app.use((req, res) => {
    res.status(404).json({ success: false, message: 'Route not found' });
});

// Global Error Handler
app.use((err, req, res, next) => {
    console.error('Unhandled Error:', err.stack || err);
    const statusCode = err.status || err.statusCode || 500;
    res.status(statusCode).json({
        success: false,
        message: err.message || 'Internal Server Error',
        errors: err.errors || undefined
    });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));