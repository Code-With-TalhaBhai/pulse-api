const express = require('express');
const router = express.Router();
const authMiddleware = require('../middlewares/auth');
const analyticsController = require('../controllers/analyticsController');

router.use(authMiddleware);

router.get('/', analyticsController.getAnalytics);

module.exports = router;
