const express = require('express');
const router = express.Router();
const { getDb } = require('../lib/db');
const { getCurrentUser, getUserTeamRole } = require('../lib/auth');

// list teams
router.get('/', async (req, res) => {
  const user = await getCurrentUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  const sql = getDb();
  const teams = await sql`
    SELECT t.id, t.name, t.created_at, tm.role,
      (SELECT COUNT(*)::int FROM team_members WHERE team_id = t.id) as member_count,
      (SELECT COUNT(*)::int FROM projects WHERE team_id = t.id) as project_count
    FROM teams t
    JOIN team_members tm ON tm.team_id = t.id
    WHERE tm.user_id = ${user.id}
    ORDER BY t.created_at DESC
  `;

  return res.json({ teams });
});

router.post('/', async (req, res) => {
  const user = await getCurrentUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'Team name is required' });

  const sql = getDb();
  const [team] = await sql`
    INSERT INTO teams (name, created_by) VALUES (${name}, ${user.id})
    RETURNING id, name, created_at
  `;

  await sql`
    INSERT INTO team_members (team_id, user_id, role) VALUES (${team.id}, ${user.id}, 'owner')
  `;

  return res.status(201).json({ team });
});

router.patch('/', async (req, res) => {
  const user = await getCurrentUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  const { teamId, name } = req.body;
  if (!teamId || !name) return res.status(400).json({ error: 'teamId and name required' });

  const sql = getDb();
  const roleRow = await sql`
    SELECT role FROM team_members WHERE team_id = ${teamId} AND user_id = ${user.id}
  `;
  if (!roleRow[0] || roleRow[0].role !== 'owner') {
    return res.status(403).json({ error: 'Forbidden' });
  }

  const [updated] = await sql`
    UPDATE teams SET name = ${name} WHERE id = ${teamId} RETURNING id, name, created_at
  `;
  return res.json({ team: updated });
});

router.delete('/', async (req, res) => {
  const user = await getCurrentUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  const { teamId } = req.body;
  if (!teamId) return res.status(400).json({ error: 'teamId required' });

  const sql = getDb();
  const roleRow = await sql`
    SELECT role FROM team_members WHERE team_id = ${teamId} AND user_id = ${user.id}
  `;
  if (!roleRow[0] || roleRow[0].role !== 'owner') {
    return res.status(403).json({ error: 'Forbidden' });
  }

  await sql`DELETE FROM teams WHERE id = ${teamId}`;
  return res.json({ success: true });
});

module.exports = router;