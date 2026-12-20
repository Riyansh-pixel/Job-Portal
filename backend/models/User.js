const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Please enter your name'],
            trim: true
        },
        email: {
            type: String,
            required: [true, 'Please enter an email'],
            unique: true,
            lowercase: true,
            trim: true
        },
        password: {
            type: String,
            required: [true, 'Please enter a password'],
            minlength: [6, 'Password must be at least 6 characters'],
            select: false
        },
        degree: {
            type: String,
            required: [true, 'Degree is required (e.g., B.Tech, M.Tech, BCA, MCA)'],
            trim: true
        },
        branch: {
            type: String,
            required: [true, 'Branch is required (e.g., CSE, ECE, ME)'],
            trim: true
        },
        cgpa: {
            type: Number,
            required: [true, 'CGPA is required'],
            min: [0, 'CGPA cannot be negative'],
            max: [10, 'CGPA cannot be higher than 10']
        },
        passingYear: {
            type: Number,
            required: [true, 'Graduation/Passing year is required']
        }
    },
    { timestamps: true }
);

// Pre-save middleware to hash password automatically before saving
userSchema.pre('save', async function () {
    if (!this.isModified('password')) {
        return;
    }
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
});

// Helper instance method to compare passwords
userSchema.methods.matchPassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);