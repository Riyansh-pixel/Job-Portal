const mongoose = require('mongoose');

const opportunitySchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, 'Opportunity title is required'],
            trim: true
        },
        companyName: {
            type: String,
            required: [true, 'Company name is required'],
            trim: true
        },
        type: {
            type: String,
            enum: ['Internship', 'Full-Time', 'Internship + PPO'],
            required: [true, 'Type is required']
        },
        location: {
            type: String,
            required: [true, 'Location is required'],
            default: 'Remote'
        },
        stipendOrSalary: {
            type: String,
            required: [true, 'Stipend or Salary details are required']
        },
        description: {
            type: String,
            required: [true, 'Job description is required']
        },
        applyLink: {
            type: String,
            required: [true, 'Application link is required']
        },
        deadline: {
            type: Date,
            required: [true, 'Application deadline is required']
        },
        // Eligibility criteria rules
        eligibility: {
            minCgpa: {
                type: Number,
                default: 0
            },
            allowedDegrees: {
                type: [String],
                default: [] // Empty array means open to all degrees
            },
            allowedBranches: {
                type: [String],
                default: [] // Empty array means open to all branches
            },
            allowedPassingYears: {
                type: [Number],
                default: [] // Empty array means open to all passing years
            }
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model('Opportunity', opportunitySchema);