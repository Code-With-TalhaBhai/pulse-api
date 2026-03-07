const express = require('express');
const router = express.Router();
const authMiddleware = require('../middlewares/auth');
const logsController = require('../controllers/logsController');

router.use(authMiddleware);

router.get('/', logsController.listLogs);

module.exports = router;
