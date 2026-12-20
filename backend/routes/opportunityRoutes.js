const express = require('express');
const router = express.Router();
const opportunityController = require('../controllers/opportunityController');

// Import your JWT authentication middleware
const { protect } = require('../middleware/authMiddleware');

// Public routes
router.get('/filter', opportunityController.filterOpportunities);
router.get('/search', opportunityController.filterOpportunities);
router.get('/:id', opportunityController.getOpportunityById);

// Protected routes (Require login)
router.post('/', protect, opportunityController.createOpportunity);
router.put('/:id', protect, opportunityController.updateOpportunity);
router.delete('/:id', protect, opportunityController.deleteOpportunity);

module.exports = router;