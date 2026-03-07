const { getDb } = require('../lib/db');
const { getUserTeamRole } = require('../lib/auth');

exports.listMembers = async (req, res) => {
  const user = req.user;
  console.log('listMembers req.params:', req.params, 'originalUrl', req.originalUrl);
  const teamId = parseInt(req.params.teamId, 10);
  if (isNaN(teamId)) {
    return res.status(400).json({ error: 'Invalid teamId' });
  }
  const sql = getDb();

  const check = await sql`SELECT id FROM team_members WHERE team_id = ${teamId} AND user_id = ${user.id}`;
  if (check.length === 0) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  const members = await sql`
    SELECT tm.id, tm.role, tm.created_at, u.id as user_id, u.name, u.email
    FROM team_members tm
    JOIN users u ON u.id = tm.user_id
    WHERE tm.team_id = ${teamId}
    ORDER BY tm.created_at ASC
  `;

  return res.json({ members });
};

exports.addMember = async (req, res) => {
  const user = req.user;

  const teamId = parseInt(req.params.teamId, 10);
  if (isNaN(teamId)) {
    return res.status(400).json({ error: 'Invalid teamId' });
  }
  const role = await getUserTeamRole(user.id, teamId);
  if (role !== 'owner') {
    return res.status(403).json({ error: 'Only owners can add members' });
  }

  const { email, memberRole } = req.body;
  if (!email || !memberRole) {
    return res.status(400).json({ error: 'Email and role are required' });
  }

  const sql = getDb();
  const users = await sql`SELECT id FROM users WHERE email = ${email}`;
  if (users.length === 0) {
    return res.status(404).json({ error: 'User not found' });
  }

  const existing = await sql`
    SELECT id FROM team_members WHERE team_id = ${teamId} AND user_id = ${users[0].id}
  `;
  if (existing.length > 0) {
    return res.status(409).json({ error: 'User is already a team member' });
  }

  await sql`
    INSERT INTO team_members (team_id, user_id, role) 
    VALUES (${teamId}, ${users[0].id}, ${memberRole})
  `;

  return res.status(201).json({ success: true });
};

exports.updateMember = async (req, res) => {
  const user = req.user;

  const teamId = parseInt(req.params.teamId, 10);
  if (isNaN(teamId)) {
    return res.status(400).json({ error: 'Invalid teamId' });
  }
  const role = await getUserTeamRole(user.id, teamId);
  if (role !== 'owner') {
    return res.status(403).json({ error: 'Only owners can update members' });
  }

  const { memberId, newRole } = req.body;
  if (!memberId || !newRole) {
    return res.status(400).json({ error: 'memberId and newRole required' });
  }

  const sql = getDb();
  await sql`
    UPDATE team_members SET role = ${newRole} WHERE id = ${memberId} AND team_id = ${teamId}
  `;

  return res.json({ success: true });
};

exports.removeMember = async (req, res) => {
  const user = req.user;

  const teamId = parseInt(req.params.teamId, 10);
  if (isNaN(teamId)) {
    return res.status(400).json({ error: 'Invalid teamId' });
  }
  const role = await getUserTeamRole(user.id, teamId);
  if (role !== 'owner') {
    return res.status(403).json({ error: 'Only owners can remove members' });
  }

  const { memberId } = req.body;
  if (!memberId) return res.status(400).json({ error: 'memberId required' });

  const sql = getDb();

  const selfCheck = await sql`
    SELECT user_id FROM team_members WHERE id = ${memberId} AND team_id = ${teamId}
  `;
  if (selfCheck[0]?.user_id === user.id) {
    return res.status(400).json({ error: 'Cannot remove yourself' });
  }

  await sql`
    DELETE FROM team_members WHERE id = ${memberId} AND team_id = ${teamId}
  `;

  return res.json({ success: true });
};