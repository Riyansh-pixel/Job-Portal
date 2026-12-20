const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');

// 1. JWT Verification Middleware
const protect = async (req, res, next) => {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            // Extract user id from decoded.user.id
            req.user = await User.findById(decoded.user.id).select('-password');

            if (!req.user) {
                return res.status(401).json({
                    success: false,
                    message: 'User no longer exists'
                });
            }

            return next();
        } catch (error) {
            console.error('JWT Verification Error:', error.message);
            return res.status(401).json({
                success: false,
                message: 'Not authorized, token failed'
            });
        }
    }

    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'Not authorized, no token provided'
        });
    }
};

// 2. Express-Validator Rules for Registration
const registerValidationRules = () => [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').trim().notEmpty().withMessage('Email is required').isEmail().withMessage('Please provide a valid email address').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
    body('degree').trim().notEmpty().withMessage('Degree is required'),
    body('branch').trim().notEmpty().withMessage('Branch is required'),
    body('cgpa').notEmpty().withMessage('CGPA is required').isFloat({ min: 0, max: 10 }).withMessage('CGPA must be a number between 0.0 and 10.0'),
    body('passingYear').notEmpty().withMessage('Passing year is required').isInt({ min: 2000, max: 2100 }).withMessage('Please provide a valid graduation year')
];

// 3. Express-Validator Rules for Login
const loginValidationRules = () => [
    body('email').trim().notEmpty().withMessage('Email is required').isEmail().withMessage('Please provide a valid email address').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required')
];

// 4. Validation Execution Middleware
const validate = (req, res, next) => {
    const errors = validationResult(req);
    if (errors.isEmpty()) {
        return next();
    }
    const extractedErrors = errors.array().map(err => ({ field: err.path, message: err.msg }));
    return res.status(400).json({
        success: false,
        message: extractedErrors[0].message,
        errors: extractedErrors
    });
};

module.exports = {
    protect,
    registerValidationRules,
    loginValidationRules,
    validate
};