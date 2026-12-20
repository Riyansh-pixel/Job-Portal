const axios = require('axios');

// Helper to retrieve and validate headers
const getHeaders = () => {
    const apiKey = (process.env.RAPIDAPI_KEY || '').trim();
    return {
        'x-rapidapi-host': 'jsearch.p.rapidapi.com',
        'x-rapidapi-key': apiKey,
        'Content-Type': 'application/json'
    };
};

// Helper function to process raw job fields into standard schema matching Opportunity model
const mapJobPayload = (job) => {
    const city = job.job_city ? job.job_city.trim() : '';
    const state = job.job_state ? job.job_state.trim() : '';
    const country = job.job_country ? job.job_country.trim() : '';
    const locationStr = job.job_is_remote
        ? 'Remote'
        : (job.job_location || [city, state, country].filter(Boolean).join(', ') || 'Not Specified');

    let salaryDisplay = 'Competitive';
    if (job.job_salary_string) {
        salaryDisplay = job.job_salary_string;
    } else if (job.job_max_salary) {
        const currency = job.job_salary_currency || '$';
        const period = job.job_salary_period ? `/${job.job_salary_period.toLowerCase()}` : '/year';
        const minSalary = job.job_min_salary ? `${currency}${job.job_min_salary} - ` : '';
        salaryDisplay = `${minSalary}${currency}${job.job_max_salary}${period}`;
    }

    // Keep the raw employment type around (lowercased) so callers/filters can
    // match against it without having to re-derive it from the display label.
    const rawEmploymentType = (job.job_employment_type || job.job_employment_types?.[0] || '').toUpperCase();
    const isFullTime = rawEmploymentType === 'FULLTIME' || job.job_employment_types?.includes('FULLTIME');
    const isIntern = rawEmploymentType === 'INTERN' || job.job_employment_types?.includes('INTERN');
    const isPartTime = rawEmploymentType === 'PARTTIME' || job.job_employment_types?.includes('PARTTIME');
    const isContract = rawEmploymentType === 'CONTRACTOR' || job.job_employment_types?.includes('CONTRACTOR');

    let typeLabel = 'Full-Time';
    if (isIntern) typeLabel = 'Internship';
    else if (isPartTime) typeLabel = 'Part-Time';
    else if (isContract) typeLabel = 'Contract';
    else if (isFullTime) typeLabel = 'Full-Time';

    return {
        job_id: job.job_id,
        title: job.job_title || 'Untitled Position',
        companyName: job.employer_name || 'Unknown Company',
        logo: job.employer_logo || null,
        location: locationStr,
        type: typeLabel,
        rawEmploymentType, // e.g. 'FULLTIME', 'INTERN', 'PARTTIME', 'CONTRACTOR' - useful for filtering
        isRemote: !!job.job_is_remote,
        stipendOrSalary: salaryDisplay,
        applyLink: job.job_apply_link || job.job_google_link || '#',
        description: job.job_description || 'No description provided.',
        deadline: job.job_offer_expiration_timestamp
            ? new Date(job.job_offer_expiration_timestamp * 1000)
            : null,
        eligibility: {
            minCgpa: 0,
            allowedDegrees: [],
            allowedBranches: [],
            allowedPassingYears: []
        }
    };
};

// Small helper to safely extract the jobs array regardless of minor shape differences
const extractJobs = (responseData) => {
    if (Array.isArray(responseData?.data?.jobs)) return responseData.data.jobs;
    if (Array.isArray(responseData?.data)) return responseData.data;
    if (Array.isArray(responseData?.jobs)) return responseData.jobs;
    return [];
};

// Shared "endpoint not subscribed" message builder
const buildErrorMessage = (err) => {
    let message = err.response?.data?.message || 'Error communicating with JSearch API';
    if (err.response?.status === 404 && message.includes('Endpoint')) {
        message =
            'RAPIDAPI_KEY is not subscribed to the JSearch API, or your JSearch subscription is inactive. ' +
            'Please subscribe to JSearch on RapidAPI: https://rapidapi.com/letscrape-65522533-5240-4aa3-bb70-ffa70f69a53d/api/jsearch';
    }
    return message;
};

// 1. Fetch Realtime Jobs (GET /api/external/realtime)
exports.getRealtimeJobs = async (req, res, next) => {
    try {
        if (!process.env.RAPIDAPI_KEY) {
            return res.status(500).json({ success: false, message: 'RAPIDAPI_KEY is missing in environment variables.' });
        }

        const response = await axios.get('https://jsearch.p.rapidapi.com/search-v2', {
            headers: getHeaders(),
            params: {
                query: req.query.query || 'developer or it or ai jobs in india',
                country: req.query.country || 'in',
                num_pages: '4',
                date_posted: 'all'
            }
        });

        const rawJobs = extractJobs(response.data);
        const formattedJobs = rawJobs.map(mapJobPayload);

        return res.status(200).json({
            success: true,
            count: formattedJobs.length,
            data: formattedJobs
        });
    } catch (err) {
        console.error('Server Realtime Error:', err.response?.data || err.message);
        return res.status(err.response?.status || 500).json({
            success: false,
            message: buildErrorMessage(err),
            error: err.message
        });
    }
};

// 2. Fetch Job Details by ID (GET /api/external/details)
exports.getJobDetails = async (req, res, next) => {
    try {
        const { job_id } = req.query;

        if (!job_id) {
            return res.status(400).json({ success: false, message: 'job_id query parameter is required' });
        }

        if (!process.env.RAPIDAPI_KEY) {
            return res.status(500).json({ success: false, message: 'RAPIDAPI_KEY is missing in environment variables.' });
        }

        const response = await axios.get('https://jsearch.p.rapidapi.com/job-details', {
            headers: getHeaders(),
            params: { job_id }
        });

        const jobsArr = extractJobs(response.data);
        const job = jobsArr[0] || null;

        if (!job) {
            return res.status(404).json({ success: false, message: 'Job details not found' });
        }

        const expMonths = job.job_required_experience?.required_experience_in_months || 0;

        return res.status(200).json({
            success: true,
            data: {
                ...mapJobPayload(job),
                experienceYears: expMonths ? Number((expMonths / 12).toFixed(1)) : 0,
                requiredSkills: job.job_required_skills || job.required_technologies || [],
                qualifications: job.job_highlights?.Qualifications || [],
                responsibilities: job.job_highlights?.Responsibilities || []
            }
        });
    } catch (err) {
        console.error('Details Fetch Error:', err.response?.data || err.message);
        return res.status(err.response?.status || 500).json({
            success: false,
            message: buildErrorMessage(err),
            error: err.message
        });
    }
};

// 3. Filter/Search Jobs (GET /api/external/filter)
exports.filterJobs = async (req, res, next) => {
    try {
        if (!process.env.RAPIDAPI_KEY) {
            return res.status(500).json({ success: false, message: 'RAPIDAPI_KEY is missing in environment variables.' });
        }

        const {
            query = '',
            location = '',
            country = 'in',
            company = '',
            jobType = '',
            remote = false,
            page = 1,
            degree = '',
            branch = ''
        } = req.query || {};

        // Only role + location go into the free-text search query.
        // company/jobType/degree/branch are applied as post-fetch filters below,
        // since stuffing them into the query string returns zero real matches.
        const baseRole = String(query).trim() || 'developer';
        let searchQuery = baseRole;
        if (String(location).trim()) searchQuery += ` in ${String(location).trim()}`;

        const params = {
            query: searchQuery,
            country: country || 'in',
            page: String(page),
            num_pages: '1',
            date_posted: 'all'
        };

        if (remote === true || remote === 'true') {
            params.remote_jobs_only = 'true';
        }

        console.log(`[Filter Search] Query: "${searchQuery}" | country=${params.country}`);

        const response = await axios.get('https://jsearch.p.rapidapi.com/search-v2', {
            headers: getHeaders(),
            params
        });

        const rawJobs = extractJobs(response.data);
        let formattedJobs = rawJobs.map(mapJobPayload);

        // --- Post-fetch filters (operate on MAPPED field names) ---

        if (company) {
            const c = String(company).trim().toLowerCase();
            formattedJobs = formattedJobs.filter(j =>
                j.companyName?.toLowerCase().includes(c)
            );
        }

        if (jobType) {
            const jt = String(jobType).trim().toLowerCase();
            formattedJobs = formattedJobs.filter(j =>
                j.type?.toLowerCase().includes(jt) ||
                j.rawEmploymentType?.toLowerCase().includes(jt)
            );
        }

        // degree and branch are checked independently (both must pass if both given),
        // not concatenated into one substring - real postings rarely phrase it that way.
        if (degree) {
            const d = String(degree).trim().toLowerCase();
            formattedJobs = formattedJobs.filter(j =>
                j.description?.toLowerCase().includes(d) || j.title?.toLowerCase().includes(d)
            );
        }
        if (branch) {
            const b = String(branch).trim().toLowerCase();
            formattedJobs = formattedJobs.filter(j =>
                j.description?.toLowerCase().includes(b) || j.title?.toLowerCase().includes(b)
            );
        }

        return res.status(200).json({
            success: true,
            count: formattedJobs.length,
            data: formattedJobs
        });
    } catch (error) {
        console.error('External API Filter Error:', error.response?.data || error.message);
        return res.status(error.response?.status || 500).json({
            success: false,
            message: buildErrorMessage(error),
            error: error.message
        });
    }
};