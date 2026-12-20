const express = require('express');
const router = express.Router();

const {
    registerUser,
    loginUser,
    getProfile
} = require('../controllers/authController');

const {
    protect,
    registerValidationRules,
    loginValidationRules,
    validate
} = require('../middleware/authMiddleware');

// Public endpoints with validation
router.post('/register', registerValidationRules(), validate, registerUser);
router.post('/login', loginValidationRules(), validate, loginUser);

// Protected endpoint
router.get('/profile', protect, getProfile);

module.exports = router;