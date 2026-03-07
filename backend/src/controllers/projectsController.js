const { getDb } = require('../lib/db');

exports.listProjects = async (req, res) => {
  const user = req.user;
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
};

exports.createProject = async (req, res) => {
  const user = req.user;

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
};

exports.updateProject = async (req, res) => {
  const user = req.user;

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
};

exports.deleteProject = async (req, res) => {
  const user = req.user;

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
};