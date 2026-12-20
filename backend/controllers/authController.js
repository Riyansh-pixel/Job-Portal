const User = require('../models/User');
const jwt = require('jsonwebtoken');

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
exports.registerUser = async (req, res, next) => {
    try {
        const { name, email, password, degree, branch, cgpa, passingYear } = req.body;

        // 1. Check if user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: 'User already exists.'
            });
        }

        // 2. Create user (Password hashing is automatically handled by pre('save') hook in User model)
        const user = await User.create({
            name,
            email,
            password,
            degree,
            branch,
            cgpa,
            passingYear
        });

        // 3. Generate JWT Payload & Token to auto-login the registered user
        const payload = {
            user: {
                id: user._id,
                email: user.email,
                name: user.name
            }
        };

        const token = jwt.sign(
            payload,
            process.env.JWT_SECRET,
            { expiresIn: '1d' }
        );

        // 4. Return success response with token and user details
        return res.status(201).json({
            success: true,
            message: 'User registered successfully.',
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email
            }
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err.message || 'Server error during registration.'
        });
    }
};

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
// @access  Public
exports.loginUser = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        // 1. Validate input Presence
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Please provide email and password.'
            });
        }

        // 2. Find user & explicitly select password field (overriding select: false)
        const user = await User.findOne({ email }).select('+password');
        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials.'
            });
        }

        // 3. Match password using model instance method
        const isMatch = await user.matchPassword(password);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials.'
            });
        }

        // 4. Generate JWT Payload & Token
        // 4. Generate JWT Payload & Token
        const payload = {
            user: {
                id: user._id,
                email: user.email,
                name: user.name
            }
        };

        const token = jwt.sign(
            payload,
            process.env.JWT_SECRET,
            { expiresIn: '1d' }
        );

        // 5. Send token response
        return res.status(200).json({
            success: true,
            message: 'Login successful.',
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email
            }
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err.message || 'Server error during login.'
        });
    }
};

// @desc    Get current logged-in user profile
// @route   GET /api/auth/profile
// @access  Private (Requires protect middleware)
exports.getProfile = async (req, res, next) => {
    try {
        // req.user is attached by protect middleware
        return res.status(200).json({
            success: true,
            data: req.user
        });
    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err.message || 'Server error while fetching profile.'
        });
    }
};