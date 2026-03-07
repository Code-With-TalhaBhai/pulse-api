const express = require('express');
// mergeParams needed to access :teamId from parent mount path
const router = express.Router({ mergeParams: true });
const authMiddleware = require('../middlewares/auth');
const teamMembersController = require('../controllers/teamMembersController');

router.use(authMiddleware);

router.get('/', teamMembersController.listMembers);
router.post('/', teamMembersController.addMember);
router.patch('/', teamMembersController.updateMember);
router.delete('/', teamMembersController.removeMember);

module.exports = router;
