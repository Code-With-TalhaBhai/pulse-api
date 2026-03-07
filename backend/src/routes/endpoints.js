const express = require('express');
const router = express.Router();
const authMiddleware = require('../middlewares/auth');
const endpointsController = require('../controllers/endpointsController');

router.use(authMiddleware);

router.get('/', endpointsController.listEndpoints);
router.post('/', endpointsController.createEndpoint);
router.patch('/', endpointsController.updateEndpoint);
router.delete('/', endpointsController.deleteEndpoint);

module.exports = router;
