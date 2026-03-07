const express = require('express');
const router = express.Router();
const authMiddleware = require('../middlewares/auth');
const teamMembersController = require('../controllers/teamMembersController');

router.use(authMiddleware);

router.get('/', teamMembersController.listMembers);
router.post('/', teamMembersController.addMember);
router.patch('/', teamMembersController.updateMember);
router.delete('/', teamMembersController.removeMember);

module.exports = router;
