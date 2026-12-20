import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useAuth } from './AuthContext';
import AuthModal from './AuthModal';

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'https://job-portal-eight-sable.vercel.app/').replace(/\/$/, '');

export default function JobDashboard() {
    const { user, token, isAuthenticated, logout } = useAuth();

    const [activeTab, setActiveTab] = useState('internal');
    const [jobs, setJobs] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [selectedJob, setSelectedJob] = useState(null);

    // Separate loading/error state for the "View Details" call so it doesn't
    // blow away the job list while a single card's details are being fetched.
    const [loadingDetails, setLoadingDetails] = useState(false);
    const [detailsError, setDetailsError] = useState(null);

    // Modals
    const [showPostModal, setShowPostModal] = useState(false);
    const [showAuthModal, setShowAuthModal] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [editingId, setEditingId] = useState(null);

    // Filters
    const [filters, setFilters] = useState({
        query: '',
        location: '',
        company: '',
        jobType: '',
        remote: false,
        cgpa: '',
        degree: '',
        branch: '',
        passingYear: ''
    });

    // Job Form
    const initialFormState = {
        title: '',
        companyName: '',
        location: '',
        type: 'Full-Time',
        stipendOrSalary: '',
        applyLink: '',
        description: '',
        deadline: '',
        eligibility: {
            minCgpa: 0,
            allowedDegrees: '',
            allowedBranches: '',
            allowedPassingYears: ''
        }
    };
    const [formData, setFormData] = useState(initialFormState);

    // Helper: Ownership Validation
    const isJobOwner = (job) => {
        if (!user || !job?.postedBy) return false;
        const ownerId = typeof job.postedBy === 'object' ? job.postedBy._id : job.postedBy;
        return String(ownerId) === String(user.id || user._id);
    };

    const getAuthHeaders = () => (token ? { Authorization: `Bearer ${token}` } : {});

    const handleFilterChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFilters((prev) => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    // 1. Fetch Jobs based on active tab (default / unfiltered load)
    //    - internal -> GET /opportunities/filter (no filter values applied yet)
    //    - external -> GET /api/external/realtime  (fires automatically when
    //      the "External Live Jobs" tab is opened)
    const fetchJobs = useCallback(async () => {
        setLoading(true);
        setError(null);
        setDetailsError(null);
        setSelectedJob(null);

        try {
            let res;

            if (activeTab === 'external') {
                res = await axios.get(`${API_BASE_URL}/external/realtime`);
            } else {
                const payload = {
                    query: filters.query,
                    location: filters.location,
                    company: filters.company,
                    jobType: filters.jobType,
                    ...(filters.cgpa && { cgpa: Number(filters.cgpa) }),
                    ...(filters.degree && { degree: filters.degree }),
                    ...(filters.branch && { branch: filters.branch }),
                    ...(filters.passingYear && { passingYear: Number(filters.passingYear) })
                };

                res = await axios.get(`${API_BASE_URL}/opportunities/filter`, {
                    params: payload
                });
            }

            if (res.data?.success && Array.isArray(res.data.data)) {
                setJobs(res.data.data);
                if (res.data.data.length > 0) {
                    setSelectedJob(res.data.data[0]);
                }
            } else {
                setJobs([]);
                setError(res.data?.message || 'The server returned an unexpected response.');
            }
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to load jobs');
            setJobs([]);
        } finally {
            setLoading(false);
        }
    }, [activeTab, filters.query, filters.location, filters.company, filters.jobType, filters.cgpa, filters.degree, filters.branch, filters.passingYear]);

    // Load the default/unfiltered feed whenever the tab changes
    // (this is what fires GET /api/external/realtime the moment the
    // "External Live Jobs" tab is clicked).
    useEffect(() => {
        fetchJobs();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeTab]);

    // 2. Apply Filters button
    //    - internal -> POST /opportunities/filter (unchanged)
    //    - external -> POST /api/external/filter
    const handleApplyFilters = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        setDetailsError(null);
        setSelectedJob(null);

        try {
            let res;

            if (activeTab === 'external') {
                const params = {
                    query: filters.query,
                    location: filters.location,
                    company: filters.company,
                    jobType: filters.jobType,
                    remote: filters.remote
                };
                res = await axios.get(`${API_BASE_URL}/external/filter`, { params });
            } else {
                const params = {
                    query: filters.query,
                    location: filters.location,
                    company: filters.company,
                    jobType: filters.jobType,
                    ...(filters.cgpa && { cgpa: Number(filters.cgpa) }),
                    ...(filters.degree && { degree: filters.degree }),
                    ...(filters.branch && { branch: filters.branch }),
                    ...(filters.passingYear && { passingYear: Number(filters.passingYear) })
                };
                res = await axios.get(`${API_BASE_URL}/opportunities/filter`, { params });
            }

            if (res.data?.success && Array.isArray(res.data.data)) {
                setJobs(res.data.data);
                if (res.data.data.length > 0) {
                    setSelectedJob(res.data.data[0]);
                }
            } else {
                setJobs([]);
                setError(res.data?.message || 'The server returned an unexpected response.');
            }
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to apply filters');
            setJobs([]);
        } finally {
            setLoading(false);
        }
    };

    // 3. View Details button (external jobs only)
    //    -> GET /api/external/details?id=<job_id>
    const fetchExternalJobDetails = async (job) => {
        const jobId = job.job_id || job._id || job.id;
        setLoadingDetails(true);
        setDetailsError(null);

        try {
            const res = await axios.get(`${API_BASE_URL}/external/details`, {
                params: { job_id: jobId }
            });

            if (res.data?.success) {
                // Merge so we keep any summary fields not returned by /details
                setSelectedJob((prev) => ({ ...prev, ...job, ...res.data.data }));
            } else {
                setSelectedJob(job);
            }
        } catch (err) {
            setDetailsError(err.response?.data?.message || 'Failed to load job details');
            setSelectedJob(job);
        } finally {
            setLoadingDetails(false);
        }
    };

    const handleJobCardClick = (job) => {
        if (activeTab === 'external') {
            fetchExternalJobDetails(job);
        } else {
            setSelectedJob(job);
        }
    };

    const handleFormSubmit = async (e) => {
        e.preventDefault();
        if (!isAuthenticated) {
            setShowAuthModal(true);
            return;
        }

        try {
            const formattedPayload = {
                ...formData,
                eligibility: {
                    minCgpa: Number(formData.eligibility.minCgpa) || 0,
                    allowedDegrees: formData.eligibility.allowedDegrees
                        ? formData.eligibility.allowedDegrees.split(',').map((s) => s.trim())
                        : [],
                    allowedBranches: formData.eligibility.allowedBranches
                        ? formData.eligibility.allowedBranches.split(',').map((s) => s.trim())
                        : [],
                    allowedPassingYears: formData.eligibility.allowedPassingYears
                        ? formData.eligibility.allowedPassingYears.split(',').map((y) => Number(y.trim()))
                        : []
                }
            };

            if (isEditing) {
                await axios.put(`${API_BASE_URL}/opportunities/${editingId}`, formattedPayload, {
                    headers: getAuthHeaders()
                });
            } else {
                await axios.post(`${API_BASE_URL}/opportunities`, formattedPayload, {
                    headers: getAuthHeaders()
                });
            }

            setShowPostModal(false);
            setFormData(initialFormState);
            setIsEditing(false);
            setEditingId(null);
            fetchJobs();
        } catch (err) {
            alert(err.response?.data?.message || 'Error saving opportunity');
        }
    };

    const handleDeleteJob = async (jobId) => {
        if (!window.confirm('Are you sure you want to delete this posting?')) return;
        try {
            await axios.delete(`${API_BASE_URL}/opportunities/${jobId}`, {
                headers: getAuthHeaders()
            });
            fetchJobs();
        } catch (err) {
            alert(err.response?.data?.message || 'Failed to delete job');
        }
    };

    const openEditModal = (job) => {
        setIsEditing(true);
        setEditingId(job.job_id || job._id);
        setFormData({
            title: job.title,
            companyName: job.companyName,
            location: job.location,
            type: job.type,
            stipendOrSalary: job.stipendOrSalary,
            applyLink: job.applyLink,
            description: job.description,
            deadline: job.deadline ? job.deadline.substring(0, 10) : '',
            eligibility: {
                minCgpa: job.eligibility?.minCgpa || 0,
                allowedDegrees: job.eligibility?.allowedDegrees?.join(', ') || '',
                allowedBranches: job.eligibility?.allowedBranches?.join(', ') || '',
                allowedPassingYears: job.eligibility?.allowedPassingYears?.join(', ') || ''
            }
        });
        setShowPostModal(true);
    };

    return (
        <div style={styles.pageWrapper}>
            {/* Top Navbar */}
            <nav style={styles.navbar}>
                <div style={styles.navBrand}>
                    <span style={styles.navLogo}>💼</span> CareerHub Dashboard
                </div>
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                    {isAuthenticated ? (
                        <>
                            <button
                                style={styles.postBtn}
                                onClick={() => {
                                    setIsEditing(false);
                                    setFormData(initialFormState);
                                    setShowPostModal(true);
                                }}
                            >
                                + Post New Job
                            </button>
                            <button style={styles.logoutBtn} onClick={logout}>
                                Logout
                            </button>
                        </>
                    ) : (
                        <button style={styles.loginBtn} onClick={() => setShowAuthModal(true)}>
                            Login / Register
                        </button>
                    )}
                </div>
            </nav>

            {/* Hero Banner & Tabs */}
            <div style={styles.heroSection}>
                <h2 style={styles.heroTitle}>Discover Your Next Career Step</h2>
                <p style={styles.heroSubtitle}>
                    Switch between verified campus placements and external live openings
                </p>

                <div style={styles.tabContainer}>
                    <button
                        style={{
                            ...styles.tabBtn,
                            ...(activeTab === 'internal' ? styles.activeTab : {})
                        }}
                        onClick={() => setActiveTab('internal')}
                    >
                        🏫 Local Campus Jobs
                    </button>
                    <button
                        style={{
                            ...styles.tabBtn,
                            ...(activeTab === 'external' ? styles.activeTab : {})
                        }}
                        onClick={() => setActiveTab('external')}
                    >
                        🌐 External Live Jobs
                    </button>
                </div>
            </div>

            {/* Main Container */}
            <div style={styles.contentContainer}>
                {/* Filter Bar */}
                <form onSubmit={handleApplyFilters} style={styles.filterCard}>
                    <div style={styles.filterGrid}>
                        <input
                            type="text"
                            name="query"
                            placeholder="Search Role / Title"
                            value={filters.query}
                            onChange={handleFilterChange}
                            style={styles.input}
                        />
                        <input
                            type="text"
                            name="location"
                            placeholder="Location"
                            value={filters.location}
                            onChange={handleFilterChange}
                            style={styles.input}
                        />
                        <input
                            type="text"
                            name="company"
                            placeholder="Company"
                            value={filters.company}
                            onChange={handleFilterChange}
                            style={styles.input}
                        />
                        <select name="jobType" value={filters.jobType} onChange={handleFilterChange} style={styles.input}>
                            <option value="">All Employment Types</option>
                            <option value="Full-Time">Full-Time</option>
                            <option value="Internship">Internship</option>
                        </select>
                    </div>

                    <div style={styles.filterFooter}>
                        {activeTab === 'external' && (
                            <label style={styles.checkboxLabel}>
                                <input
                                    type="checkbox"
                                    name="remote"
                                    checked={filters.remote}
                                    onChange={handleFilterChange}
                                />
                                Remote Only
                            </label>
                        )}
                        <button type="submit" style={styles.filterSubmitBtn}>Apply Filters</button>
                    </div>
                </form>

                {error && <div style={styles.errorBanner}>{error}</div>}

                {/* Dashboard Split View */}
                <div style={styles.dashboardGrid}>
                    {/* Left Column: Job Feed */}
                    <div style={styles.feedColumn}>
                        <div style={styles.feedHeader}>
                            <span style={styles.feedCount}>
                                Showing <strong>{jobs.length}</strong> {activeTab === 'internal' ? 'Campus' : 'External'} Jobs
                            </span>
                        </div>

                        {loading ? (
                            <div style={styles.statusBox}>Loading listings...</div>
                        ) : jobs.length === 0 ? (
                            <div style={styles.statusBox}>No jobs match your current search criteria.</div>
                        ) : (
                            jobs.map((job) => {
                                const jobId = job.job_id || job._id || job.id;
                                const isSelected = selectedJob && (
                                    selectedJob.job_id === jobId ||
                                    selectedJob._id === jobId ||
                                    selectedJob.id === jobId
                                );

                                return (
                                    <div
                                        key={jobId}
                                        style={{
                                            ...styles.jobCard,
                                            ...(isSelected ? styles.activeJobCard : {})
                                        }}
                                        onClick={() => handleJobCardClick(job)}
                                    >
                                        <div style={styles.cardHeader}>
                                            <div>
                                                <h4 style={styles.cardTitle}>{job.title}</h4>
                                                <p style={styles.cardCompany}>{job.companyName}</p>
                                            </div>
                                            <span style={styles.typeTag}>{job.type}</span>
                                        </div>

                                        <div style={styles.cardMeta}>
                                            <span>📍 {job.location}</span>
                                            <span>💰 {job.stipendOrSalary}</span>
                                        </div>

                                        {/* External tab: explicit call to /api/external/details */}
                                        {activeTab === 'external' && (
                                            <div style={styles.cardActions} onClick={(e) => e.stopPropagation()}>
                                                <button
                                                    style={styles.detailsBtn}
                                                    onClick={() => fetchExternalJobDetails(job)}
                                                >
                                                    View Details
                                                </button>
                                            </div>
                                        )}

                                        {/* Internal tab: owner Edit & Delete buttons */}
                                        {activeTab === 'internal' && isJobOwner(job) && (
                                            <div style={styles.cardActions} onClick={(e) => e.stopPropagation()}>
                                                <button style={styles.editBtn} onClick={() => openEditModal(job)}>
                                                    Edit
                                                </button>
                                                <button style={styles.deleteBtn} onClick={() => handleDeleteJob(jobId)}>
                                                    Delete
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                );
                            })
                        )}
                    </div>

                    {/* Right Column: Details Pane */}
                    <div style={styles.detailsColumn}>
                        {loadingDetails ? (
                            <div style={styles.emptyDetails}>Loading full job details...</div>
                        ) : selectedJob ? (
                            <div style={styles.detailsCard}>
                                {detailsError && <div style={styles.errorBanner}>{detailsError}</div>}
                                <div style={styles.detailsTop}>
                                    <div>
                                        <span style={styles.detailsBadge}>
                                            {activeTab === 'internal' ? 'Verified Campus Job' : 'External API Post'}
                                        </span>
                                        <h2 style={styles.detailsTitle}>{selectedJob.title}</h2>
                                        <h4 style={styles.detailsCompany}>{selectedJob.companyName}</h4>
                                    </div>
                                    <a
                                        href={selectedJob.applyLink}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        style={styles.primaryApplyBtn}
                                    >
                                        Apply Now ↗
                                    </a>
                                </div>

                                <hr style={styles.divider} />

                                <div style={styles.infoGrid}>
                                    <div style={styles.infoTile}>
                                        <span style={styles.tileLabel}>Location</span>
                                        <span style={styles.tileValue}>{selectedJob.location}</span>
                                    </div>
                                    <div style={styles.infoTile}>
                                        <span style={styles.tileLabel}>Compensation</span>
                                        <span style={styles.tileValue}>{selectedJob.stipendOrSalary}</span>
                                    </div>
                                    <div style={styles.infoTile}>
                                        <span style={styles.tileLabel}>Job Type</span>
                                        <span style={styles.tileValue}>{selectedJob.type}</span>
                                    </div>
                                    {selectedJob.deadline && (
                                        <div style={styles.infoTile}>
                                            <span style={styles.tileLabel}>Application Deadline</span>
                                            <span style={styles.tileValue}>{new Date(selectedJob.deadline).toLocaleDateString()}</span>
                                        </div>
                                    )}
                                </div>

                                {selectedJob.eligibility && (
                                    <div style={styles.sectionBlock}>
                                        <h4 style={styles.sectionTitle}>Eligibility Criteria</h4>
                                        <div style={styles.eligibilityBadges}>
                                            <span style={styles.badge}>Min CGPA: {selectedJob.eligibility.minCgpa}</span>
                                            <span style={styles.badge}>
                                                Degrees: {selectedJob.eligibility.allowedDegrees?.join(', ') || 'Any'}
                                            </span>
                                            <span style={styles.badge}>
                                                Branches: {selectedJob.eligibility.allowedBranches?.join(', ') || 'Any'}
                                            </span>
                                        </div>
                                    </div>
                                )}

                                <div style={styles.sectionBlock}>
                                    <h4 style={styles.sectionTitle}>Job Description</h4>
                                    <div style={styles.descriptionText}>{selectedJob.description}</div>
                                </div>
                            </div>
                        ) : (
                            <div style={styles.emptyDetails}>
                                {activeTab === 'external'
                                    ? 'Click "View Details" on a job to load its full listing.'
                                    : 'Select a job post from the left panel to inspect full requirements.'}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Post/Edit Job Modal */}
            {showPostModal && (
                <div style={styles.modalOverlay}>
                    <div style={styles.modalCard}>
                        <div style={styles.modalHeader}>
                            <h3>{isEditing ? 'Edit Job Posting' : 'Register New Campus Job'}</h3>
                            <button style={styles.closeBtn} onClick={() => setShowPostModal(false)}>✕</button>
                        </div>

                        <form onSubmit={handleFormSubmit} style={styles.modalForm}>
                            <div style={styles.formGrid}>
                                <input
                                    type="text"
                                    placeholder="Job Title *"
                                    required
                                    value={formData.title}
                                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                    style={styles.input}
                                />
                                <input
                                    type="text"
                                    placeholder="Company Name *"
                                    required
                                    value={formData.companyName}
                                    onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                                    style={styles.input}
                                />
                                <input
                                    type="text"
                                    placeholder="Location *"
                                    required
                                    value={formData.location}
                                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                                    style={styles.input}
                                />
                                <select
                                    value={formData.type}
                                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                                    style={styles.input}
                                >
                                    <option value="Full-Time">Full-Time</option>
                                    <option value="Internship">Internship</option>
                                    <option value="Internship + PPO">Internship + PPO</option>
                                </select>
                                <input
                                    type="text"
                                    placeholder="Stipend / Salary Package *"
                                    required
                                    value={formData.stipendOrSalary}
                                    onChange={(e) => setFormData({ ...formData, stipendOrSalary: e.target.value })}
                                    style={styles.input}
                                />
                                <input
                                    type="url"
                                    placeholder="Application Link *"
                                    required
                                    value={formData.applyLink}
                                    onChange={(e) => setFormData({ ...formData, applyLink: e.target.value })}
                                    style={styles.input}
                                />
                                <input
                                    type="date"
                                    placeholder="Deadline"
                                    value={formData.deadline}
                                    onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                                    style={styles.input}
                                />
                            </div>

                            <h4 style={{ margin: '16px 0 8px 0', fontSize: '14px', color: '#374151' }}>
                                Candidate Eligibility Rules
                            </h4>
                            <div style={styles.formGrid}>
                                <input
                                    type="number"
                                    step="0.1"
                                    placeholder="Minimum CGPA (e.g. 6.5)"
                                    value={formData.eligibility.minCgpa}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            eligibility: { ...formData.eligibility, minCgpa: e.target.value }
                                        })
                                    }
                                    style={styles.input}
                                />
                                <input
                                    type="text"
                                    placeholder="Degrees (e.g. B.Tech, M.Tech)"
                                    value={formData.eligibility.allowedDegrees}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            eligibility: { ...formData.eligibility, allowedDegrees: e.target.value }
                                        })
                                    }
                                    style={styles.input}
                                />
                                <input
                                    type="text"
                                    placeholder="Branches (e.g. CSE, IT, ECE)"
                                    value={formData.eligibility.allowedBranches}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            eligibility: { ...formData.eligibility, allowedBranches: e.target.value }
                                        })
                                    }
                                    style={styles.input}
                                />
                                <input
                                    type="text"
                                    placeholder="Passing Years (e.g. 2025, 2026)"
                                    value={formData.eligibility.allowedPassingYears}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            eligibility: { ...formData.eligibility, allowedPassingYears: e.target.value }
                                        })
                                    }
                                    style={styles.input}
                                />
                            </div>

                            <textarea
                                placeholder="Job Description & Responsibilities *"
                                rows="4"
                                required
                                value={formData.description}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                style={{ ...styles.input, marginTop: '12px', width: '100%' }}
                            />

                            <div style={styles.modalActions}>
                                <button
                                    type="button"
                                    style={styles.cancelBtn}
                                    onClick={() => setShowPostModal(false)}
                                >
                                    Cancel
                                </button>
                                <button type="submit" style={styles.saveBtn}>
                                    {isEditing ? 'Save Changes' : 'Publish Opportunity'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Authentication Modal */}
            <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} />
        </div>
    );
}

const styles = {
    pageWrapper: { minHeight: '100vh', backgroundColor: '#f8fafc', fontFamily: 'Inter, system-ui, sans-serif' },
    navbar: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 32px', backgroundColor: '#0f172a', color: '#fff' },
    navBrand: { fontSize: '20px', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px' },
    navLogo: { fontSize: '24px' },
    postBtn: { backgroundColor: '#2563eb', color: '#fff', border: 'none', padding: '10px 18px', borderRadius: '6px', fontWeight: '600', cursor: 'pointer' },
    loginBtn: { backgroundColor: '#10b981', color: '#fff', border: 'none', padding: '10px 18px', borderRadius: '6px', fontWeight: '600', cursor: 'pointer' },
    logoutBtn: { backgroundColor: '#ef4444', color: '#fff', border: 'none', padding: '10px 18px', borderRadius: '6px', fontWeight: '600', cursor: 'pointer' },
    heroSection: { backgroundColor: '#1e293b', color: '#fff', padding: '40px 32px 24px', textAlign: 'center' },
    heroTitle: { fontSize: '32px', margin: '0 0 8px 0', fontWeight: '800' },
    heroSubtitle: { color: '#94a3b8', margin: '0 0 24px 0', fontSize: '15px' },
    tabContainer: { display: 'inline-flex', backgroundColor: '#0f172a', padding: '4px', borderRadius: '8px', gap: '4px' },
    tabBtn: { padding: '10px 24px', border: 'none', background: 'transparent', color: '#94a3b8', borderRadius: '6px', fontWeight: '600', cursor: 'pointer', transition: 'all 0.2s' },
    activeTab: { backgroundColor: '#2563eb', color: '#fff' },
    contentContainer: { maxWidth: '1280px', margin: '0 auto', padding: '24px 16px' },
    filterCard: { backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '16px', marginBottom: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' },
    filterGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' },
    input: { padding: '10px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px', width: '100%', boxSizing: 'border-box' },
    filterFooter: { display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '16px', marginTop: '12px' },
    checkboxLabel: { display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px', cursor: 'pointer' },
    filterSubmitBtn: { backgroundColor: '#0f172a', color: '#fff', border: 'none', padding: '8px 20px', borderRadius: '6px', fontWeight: '600', cursor: 'pointer' },
    errorBanner: { backgroundColor: '#fef2f2', color: '#991b1b', border: '1px solid #fecaca', padding: '12px', borderRadius: '8px', marginBottom: '16px' },
    dashboardGrid: { display: 'grid', gridTemplateColumns: '1fr 1.3fr', gap: '24px', minHeight: '550px' },
    feedColumn: { display: 'flex', flexDirection: 'column', gap: '12px' },
    feedHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' },
    feedCount: { fontSize: '14px', color: '#64748b' },
    statusBox: { textAlign: 'center', padding: '40px', color: '#64748b', background: '#fff', borderRadius: '8px', border: '1px solid #e2e8f0' },
    jobCard: { backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '16px', cursor: 'pointer', transition: 'all 0.15s ease' },
    activeJobCard: { borderColor: '#2563eb', boxShadow: '0 0 0 2px rgba(37, 99, 235, 0.2)' },
    cardHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' },
    cardTitle: { margin: '0 0 4px 0', fontSize: '16px', color: '#0f172a' },
    cardCompany: { margin: 0, fontSize: '14px', color: '#64748b' },
    typeTag: { backgroundColor: '#f1f5f9', color: '#334155', padding: '4px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: '600' },
    cardMeta: { display: 'flex', gap: '16px', marginTop: '12px', fontSize: '13px', color: '#64748b' },
    cardActions: { display: 'flex', gap: '8px', marginTop: '12px', paddingTop: '12px', borderTop: '1px solid #f1f5f9' },
    detailsBtn: { backgroundColor: '#ede9fe', color: '#6d28d9', border: 'none', padding: '4px 12px', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', fontWeight: '600' },
    editBtn: { backgroundColor: '#e0f2fe', color: '#0369a1', border: 'none', padding: '4px 12px', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', fontWeight: '600' },
    deleteBtn: { backgroundColor: '#fee2e2', color: '#b91c1c', border: 'none', padding: '4px 12px', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', fontWeight: '600' },
    detailsColumn: { backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '24px' },
    detailsCard: { display: 'flex', flexDirection: 'column', gap: '16px' },
    detailsTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' },
    detailsBadge: { fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.5px', color: '#2563eb', fontWeight: 'bold' },
    detailsTitle: { margin: '4px 0 2px 0', fontSize: '22px', color: '#0f172a' },
    detailsCompany: { margin: 0, fontSize: '16px', color: '#64748b', fontWeight: 'normal' },
    primaryApplyBtn: { backgroundColor: '#16a34a', color: '#fff', textDecoration: 'none', padding: '10px 20px', borderRadius: '6px', fontWeight: 'bold', fontSize: '14px' },
    divider: { border: 'none', borderTop: '1px solid #f1f5f9', margin: '4px 0' },
    infoGrid: { display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' },
    infoTile: { backgroundColor: '#f8fafc', padding: '10px 12px', borderRadius: '6px', display: 'flex', flexDirection: 'column' },
    tileLabel: { fontSize: '11px', color: '#64748b', textTransform: 'uppercase' },
    tileValue: { fontSize: '14px', fontWeight: '600', color: '#1e293b' },
    sectionBlock: { marginTop: '8px' },
    sectionTitle: { margin: '0 0 8px 0', fontSize: '15px', color: '#0f172a' },
    eligibilityBadges: { display: 'flex', flexWrap: 'wrap', gap: '8px' },
    badge: { backgroundColor: '#eff6ff', color: '#1d4ed8', padding: '6px 12px', borderRadius: '16px', fontSize: '13px', fontWeight: '500' },
    descriptionText: { fontSize: '14px', lineHeight: '1.6', color: '#334155', maxHeight: '240px', overflowY: 'auto' },
    emptyDetails: { textAlign: 'center', padding: '100px 20px', color: '#94a3b8' },
    modalOverlay: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(15, 23, 42, 0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 },
    modalCard: { backgroundColor: '#fff', borderRadius: '12px', width: '100%', maxWidth: '640px', maxHeight: '90vh', overflowY: 'auto', padding: '24px', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)' },
    modalHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0', paddingBottom: '12px', marginBottom: '16px' },
    closeBtn: { background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer', color: '#64748b' },
    modalForm: { display: 'flex', flexDirection: 'column' },
    formGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' },
    modalActions: { display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '20px' },
    cancelBtn: { padding: '10px 18px', border: '1px solid #cbd5e1', background: '#fff', borderRadius: '6px', cursor: 'pointer' },
    saveBtn: { padding: '10px 20px', border: 'none', background: '#2563eb', color: '#fff', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }
};
