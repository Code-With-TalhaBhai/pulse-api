const express = require('express');
const router = express.Router();
const authMiddleware = require('../middlewares/auth');
const dashboardController = require('../controllers/dashboardController');

// require authentication for all dashboard endpoints
router.use(authMiddleware);

router.get('/overview', dashboardController.getOverview);

module.exports = router;
