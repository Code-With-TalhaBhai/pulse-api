const express = require('express');
const router = express.Router();
const authMiddleware = require('../middlewares/auth');
const projectsController = require('../controllers/projectsController');

router.use(authMiddleware);

router.get('/', projectsController.listProjects);
router.post('/', projectsController.createProject);
router.patch('/', projectsController.updateProject);
router.delete('/', projectsController.deleteProject);

module.exports = router;
