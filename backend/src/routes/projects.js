const express = require('express');
const router = express.Router();
const { getDb } = require('../lib/db');
const { getCurrentUser } = require('../lib/auth');

router.get('/', async (req, res) => {
  const user = await getCurrentUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  const sql = getDb();
  const projects = await sql`
    SELECT p.id, p.name, p.description, p.created_at, t.name as team_name, t.id as team_id, tm.role as role,
      (SELECT COUNT(*)::int FROM api_endpoints WHERE project_id = p.id) as endpoint_count,
      (SELECT COUNT(*)::int FROM api_endpoints WHERE project_id = p.id AND status = 'active') as active_endpoint_count
    FROM projects p
    JOIN teams t ON p.team_id = t.id
    JOIN team_members tm ON tm.team_id = t.id
    WHERE tm.user_id = ${user.id}
    ORDER BY p.created_at DESC
  `;

  return res.json({ projects });
});

router.post('/', async (req, res) => {
  const user = await getCurrentUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  const { name, description, teamId } = req.body;
  if (!name || !teamId) {
    return res.status(400).json({ error: 'Name and team are required' });
  }

  const sql = getDb();

  const mem = await sql`
    SELECT role FROM team_members WHERE team_id = ${teamId} AND user_id = ${user.id}
  `;
  if (!mem[0] || (mem[0].role !== 'owner' && mem[0].role !== 'developer')) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  const [project] = await sql`
    INSERT INTO projects (team_id, name, description) 
    VALUES (${teamId}, ${name}, ${description || null})
    RETURNING id, name, description, created_at
  `;

  return res.status(201).json({ project });
});

router.patch('/', async (req, res) => {
  const user = await getCurrentUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  const { id, name, description } = req.body;
  if (!id || !name) return res.status(400).json({ error: 'id and name required' });

  const sql = getDb();
  const perm = await sql`
    SELECT tm.role FROM team_members tm
    JOIN projects p ON p.team_id = tm.team_id
    WHERE p.id = ${id} AND tm.user_id = ${user.id}
  `;
  if (!perm[0] || (perm[0].role !== 'owner' && perm[0].role !== 'developer')) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  const [updated] = await sql`
    UPDATE projects SET name = ${name}, description = ${description || null} WHERE id = ${id} RETURNING *
  `;
  return res.json({ project: updated });
});

router.delete('/', async (req, res) => {
  const user = await getCurrentUser(req);
  if (!user) return res.status(1).json({ error: 'Unauthorized' });

  const { id } = req.body;
  if (!id) return res.status(400).json({ error: 'id required' });

  const sql = getDb();
  const perm = await sql`
    SELECT tm.role FROM team_members tm
    JOIN projects p ON p.team_id = tm.team_id
    WHERE p.id = ${id} AND tm.user_id = ${user.id}
  `;
  if (!perm[0] || (perm[0].role !== 'owner' && perm[0].role !== 'developer')) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  await sql`DELETE FROM projects WHERE id = ${id}`;
  return res.json({ success: true });
});

module.exports = router;