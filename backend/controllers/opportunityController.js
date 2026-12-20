const Opportunity = require('../models/Opportunity');

// Helper to standardise internal DB data for the frontend
const formatLocalOpportunity = (job) => ({
    job_id: job._id,
    title: job.title,
    companyName: job.companyName,
    logo: null,
    location: job.location,
    type: job.type,
    stipendOrSalary: job.stipendOrSalary,
    applyLink: job.applyLink,
    description: job.description,
    deadline: job.deadline,
    eligibility: {
        minCgpa: job.eligibility?.minCgpa || 0,
        allowedDegrees: job.eligibility?.allowedDegrees || [],
        allowedBranches: job.eligibility?.allowedBranches || [],
        allowedPassingYears: job.eligibility?.allowedPassingYears || []
    },
    postedBy: job.createdBy,
    createdAt: job.createdAt,
    source: 'internal'
});

// 1. Create Opportunity (POST /api/opportunities)
exports.createOpportunity = async (req, res, next) => {
    try {
        const opportunityData = {
            ...req.body,
            createdBy: req.user._id || req.user.id
        };

        const newOpportunity = await Opportunity.create(opportunityData);

        return res.status(201).json({
            success: true,
            message: 'Opportunity posted successfully',
            data: formatLocalOpportunity(newOpportunity)
        });
    } catch (error) {
        next(error);
    }
};

// 2. Filter Opportunities by Search Query + User Profile Eligibility
exports.filterOpportunities = async (req, res, next) => {
    try {
        const data = req.query;
        const {
            query = '',
            location = '',
            company = '',
            jobType = '',
            cgpa,
            degree,
            branch,
            passingYear
        } = data;

        const dbFilter = {};

        // 1. Basic Search Filters
        if (query) dbFilter.title = { $regex: query, $options: 'i' };
        if (location) dbFilter.location = { $regex: location, $options: 'i' };
        if (company) dbFilter.companyName = { $regex: company, $options: 'i' };
        if (jobType) dbFilter.type = { $regex: jobType, $options: 'i' };

        // 2. User Profile Eligibility Matching
        if (cgpa !== undefined && cgpa !== null) {
            dbFilter['eligibility.minCgpa'] = { $lte: Number(cgpa) };
        }

        if (degree) {
            dbFilter.$or = [
                { 'eligibility.allowedDegrees': { $size: 0 } },
                { 'eligibility.allowedDegrees': degree }
            ];
        }

        if (branch) {
            const branchCondition = [
                { 'eligibility.allowedBranches': { $size: 0 } },
                { 'eligibility.allowedBranches': branch }
            ];
            dbFilter.$and = dbFilter.$and ? [...dbFilter.$and, { $or: branchCondition }] : [{ $or: branchCondition }];
        }

        if (passingYear) {
            const yearCondition = [
                { 'eligibility.allowedPassingYears': { $size: 0 } },
                { 'eligibility.allowedPassingYears': Number(passingYear) }
            ];
            dbFilter.$and = dbFilter.$and ? [...dbFilter.$and, { $or: yearCondition }] : [{ $or: yearCondition }];
        }

        const localJobs = await Opportunity.find(dbFilter)
            .populate('createdBy', 'name email')
            .sort({ createdAt: -1 });

        const formattedJobs = localJobs.map(formatLocalOpportunity);

        return res.status(200).json({
            success: true,
            count: formattedJobs.length,
            data: formattedJobs
        });
    } catch (error) {
        next(error);
    }
};

// 3. Get Single Opportunity Details (GET /api/opportunities/:id)
exports.getOpportunityById = async (req, res, next) => {
    try {
        const opportunity = await Opportunity.findById(req.params.id).populate('createdBy', 'name email');

        if (!opportunity) {
            return res.status(404).json({
                success: false,
                message: 'Opportunity not found'
            });
        }

        return res.status(200).json({
            success: true,
            data: formatLocalOpportunity(opportunity)
        });
    } catch (error) {
        next(error);
    }
};

// 4. Update Opportunity (PUT /api/opportunities/:id)
exports.updateOpportunity = async (req, res, next) => {
    try {
        const { id } = req.params;
        const userId = req.user._id || req.user.id;

        const opportunity = await Opportunity.findById(id);

        if (!opportunity) {
            return res.status(404).json({
                success: false,
                message: 'Opportunity not found'
            });
        }

        if (opportunity.createdBy && opportunity.createdBy.toString() !== userId.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Unauthorized: You can only update your own job posts'
            });
        }

        const updatedOpportunity = await Opportunity.findByIdAndUpdate(id, req.body, {
            new: true,
            runValidators: true
        });

        return res.status(200).json({
            success: true,
            message: 'Opportunity updated successfully',
            data: formatLocalOpportunity(updatedOpportunity)
        });
    } catch (error) {
        next(error);
    }
};

// 5. Delete Opportunity (DELETE /api/opportunities/:id)
exports.deleteOpportunity = async (req, res, next) => {
    try {
        const { id } = req.params;
        const userId = req.user._id || req.user.id;

        const opportunity = await Opportunity.findById(id);

        if (!opportunity) {
            return res.status(404).json({
                success: false,
                message: 'Opportunity not found'
            });
        }

        if (opportunity.createdBy && opportunity.createdBy.toString() !== userId.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Unauthorized: You can only delete your own job posts'
            });
        }

        await opportunity.deleteOne();

        return res.status(200).json({
            success: true,
            message: 'Opportunity deleted successfully'
        });
    } catch (error) {
        next(error);
    }
};