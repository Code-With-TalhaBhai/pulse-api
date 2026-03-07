const express = require('express');
const router = express.Router();
const authMiddleware = require('../middlewares/auth');
const teamsController = require('../controllers/teamsController');

router.use(authMiddleware);

router.get('/', teamsController.listTeams);
router.post('/', teamsController.createTeam);
router.patch('/', teamsController.updateTeam);
router.delete('/', teamsController.deleteTeam);

module.exports = router;
