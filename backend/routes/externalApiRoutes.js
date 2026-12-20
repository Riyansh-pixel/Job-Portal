const express = require('express');
const router = express.Router();
const externalApiController = require('../controllers/externalApiController');

router.get('/realtime', externalApiController.getRealtimeJobs);
router.get('/details', externalApiController.getJobDetails);
router.get('/filter', externalApiController.filterJobs);

module.exports = router;