const express = require('express');
const router = express.Router();
const { getDb } = require('../lib/db');
const { getCurrentUser } = require('../lib/auth');

// GET list (with optional projectId filter)
router.get('/', async (req, res) => {
  const user = await getCurrentUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  const projectId = req.query.projectId;
  const sql = getDb();
  let endpoints;

  if (projectId) {
    endpoints = await sql`
      SELECT ae.*, p.name as project_name,
        (SELECT COUNT(*)::int FROM api_logs WHERE endpoint_id = ae.id) as total_logs,
        (SELECT COALESCE(ROUND(AVG(response_time))::int, 0) FROM api_logs WHERE endpoint_id = ae.id AND logged_at > NOW() - INTERVAL '24 hours') as avg_response_time_24h,
        (SELECT COALESCE(ROUND(COUNT(*) FILTER (WHERE status_code >= 400)::numeric / NULLIF(COUNT(*)::numeric, 0) * 100, 1), 0)::float FROM api_logs WHERE endpoint_id = ae.id AND logged_at > NOW() - INTERVAL '24 hours') as error_rate_24h
      FROM api_endpoints ae
      JOIN projects p ON ae.project_id = p.id
      WHERE ae.project_id = ${parseInt(projectId, 10)}
      ORDER BY ae.created_at DESC
    `;
  } else {
    endpoints = await sql`
      SELECT ae.*, p.name as project_name,
        (SELECT COUNT(*)::int FROM api_logs WHERE endpoint_id = ae.id) as total_logs,
        (SELECT COALESCE(ROUND(AVG(response_time))::int, 0) FROM api_logs WHERE endpoint_id = ae.id AND logged_at > NOW() - INTERVAL '24 hours') as avg_response_time_24h,
        (SELECT COALESCE(ROUND(COUNT(*) FILTER (WHERE status_code >= 400)::numeric / NULLIF(COUNT(*)::numeric, 0) * 100, 1), 0)::float FROM api_logs WHERE endpoint_id = ae.id AND logged_at > NOW() - INTERVAL '24 hours') as error_rate_24h
      FROM api_endpoints ae
      JOIN projects p ON ae.project_id = p.id
      JOIN teams t ON p.team_id = t.id
      JOIN team_members tm ON tm.team_id = t.id
      WHERE tm.user_id = ${user.id}
      ORDER BY ae.created_at DESC
    `;
  }

  return res.json({ endpoints });
});

router.post('/', async (req, res) => {
  const user = await getCurrentUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  const { projectId, name, method, url, expectedResponseTime } = req.body;
  if (!projectId || !name || !method || !url) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  const sql = getDb();
  const roleRows = await sql`
    SELECT tm.role FROM team_members tm
    JOIN projects p ON p.team_id = tm.team_id
    WHERE p.id = ${projectId} AND tm.user_id = ${user.id}
  `;
  if (!roleRows[0] || (roleRows[0].role !== 'owner' && roleRows[0].role !== 'developer')) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  const [endpoint] = await sql`
    INSERT INTO api_endpoints (project_id, name, method, url, expected_response_time) 
    VALUES (${projectId}, ${name}, ${method}, ${url}, ${expectedResponseTime || 200})
    RETURNING *
  `;

  return res.status(201).json({ endpoint });
});

router.patch('/', async (req, res) => {
  const user = await getCurrentUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  const { id, name, method, url, expectedResponseTime, status } = req.body;
  if (!id || !name || !method || !url) {
    return res.status(400).json({ error: 'id,name,method,url required' });
  }

  const sql = getDb();
  const perm = await sql`
    SELECT tm.role FROM team_members tm
    JOIN projects p ON p.team_id = tm.team_id
    JOIN api_endpoints ae ON ae.project_id = p.id
    WHERE ae.id = ${id} AND tm.user_id = ${user.id}
  `;
  if (!perm[0] || (perm[0].role !== 'owner' && perm[0].role !== 'developer')) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  const [updated] = await sql`
    UPDATE api_endpoints
    SET name = ${name}, method = ${method}, url = ${url}, expected_response_time = ${expectedResponseTime || 200}, status = ${status || 'active'}
    WHERE id = ${id}
    RETURNING *
  `;

  return res.json({ endpoint: updated });
});

router.delete('/', async (req, res) => {
  const user = await getCurrentUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  const { id } = req.body;
  if (!id) return res.status(400).json({ error: 'id required' });

  const sql = getDb();
  const perm = await sql`
    SELECT tm.role FROM team_members tm
    JOIN projects p ON p.team_id = tm.team_id
    JOIN api_endpoints ae ON ae.project_id = p.id
    WHERE ae.id = ${id} AND tm.user_id = ${user.id}
  `;
  if (!perm[0] || (perm[0].role !== 'owner' && perm[0].role !== 'developer')) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  await sql`DELETE FROM api_endpoints WHERE id = ${id}`;
  return res.json({ success: true });
});

module.exports = router;