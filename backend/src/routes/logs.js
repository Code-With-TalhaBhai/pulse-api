const express = require('express');
const router = express.Router();
const authMiddleware = require('../middlewares/auth');
const logsController = require('../controllers/logsController');

router.use(authMiddleware);

router.get('/', logsController.listLogs);
router.post('/', logsController.createLog);
router.patch('/', logsController.updateLog);
router.delete('/', logsController.deleteLog);

module.exports = router;
