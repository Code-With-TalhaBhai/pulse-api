const express = require('express');
const router = express.Router();
const { getDb } = require('../lib/db');
const { getCurrentUser } = require('../lib/auth');

router.get('/', async (req, res) => {
  const user = await getCurrentUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  const { endpointId, projectId, status, page = '1', limit = '25' } = req.query;
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  const endpointNum = endpointId ? parseInt(endpointId, 10) : null;
  const projectNum = projectId ? parseInt(projectId, 10) : null;

  if (endpointId && (isNaN(endpointNum))) {
    return res.status(400).json({ error: 'Invalid endpointId' });
  }
  if (projectId && (isNaN(projectNum))) {
    return res.status(400).json({ error: 'Invalid projectId' });
  }

  const sql = getDb();

  function buildWhere(base) {
    let clause = base;
    if (status === 'error') clause += ' AND al.status_code >= 400';
    else if (status === 'success') clause += ' AND al.status_code < 400';
    return clause;
  }

  try {
    let logs;
    let totalResult;
    let stats = [];

    if (endpointNum !== null) {
      const where = buildWhere(`al.endpoint_id = ${endpointNum}`);
      const sqlText = `
      SELECT al.id, al.status_code, al.response_time, al.logged_at,
             ae.name as endpoint_name, ae.method, ae.url,
             p.name as project_name, u.name as created_by_name
      FROM api_logs al
      JOIN api_endpoints ae ON al.endpoint_id = ae.id
      JOIN projects p ON ae.project_id = p.id
      LEFT JOIN users u ON al.created_by = u.id
      WHERE ${where}
      ORDER BY al.logged_at DESC
      LIMIT ${limitNum} OFFSET ${offset}
    `;
      logs = await sql(sqlText);
      totalResult = await sql`SELECT COUNT(*)::int as count FROM api_logs al WHERE ${where}`;
      stats = await sql`
        SELECT
          COALESCE(ROUND(AVG(response_time))::int,0) as avg_response_time,
          COALESCE(ROUND(100.0 * COUNT(*) FILTER (WHERE status_code < 400) / NULLIF(COUNT(*)::numeric,0),1),0) as success_rate
        FROM api_logs al
        WHERE ${where}
      `;
    } else if (projectNum !== null) {
      const where = buildWhere(`p.id = ${projectNum}`);
      const sqlText = `
      SELECT al.id, al.status_code, al.response_time, al.logged_at,
             ae.name as endpoint_name, ae.method, ae.url,
             p.name as project_name, u.name as created_by_name
      FROM api_logs al
      JOIN api_endpoints ae ON al.endpoint_id = ae.id
      JOIN projects p ON ae.project_id = p.id
      LEFT JOIN users u ON al.created_by = u.id
      WHERE ${where}
      ORDER BY al.logged_at DESC
      LIMIT ${limitNum} OFFSET ${offset}
    `;
      logs = await sql(sqlText);
      totalResult = await sql`SELECT COUNT(*)::int as count FROM api_logs al JOIN api_endpoints ae ON al.endpoint_id = ae.id JOIN projects p ON ae.project_id = p.id WHERE ${where}`;
      stats = await sql`
        SELECT
          COALESCE(ROUND(AVG(al.response_time))::int,0) as avg_response_time,
          COALESCE(ROUND(100.0 * COUNT(*) FILTER (WHERE al.status_code < 400) / NULLIF(COUNT(*)::numeric,0),1),0) as success_rate
        FROM api_logs al
        JOIN api_endpoints ae ON al.endpoint_id = ae.id
        JOIN projects p ON ae.project_id = p.id
        WHERE ${where}
      `;
    } else {
      const where = buildWhere(`tm.user_id = ${user.id}`);
      const sqlText = `
      SELECT al.id, al.status_code, al.response_time, al.logged_at,
             ae.name as endpoint_name, ae.method, ae.url,
             p.name as project_name, u.name as created_by_name
      FROM api_logs al
      JOIN api_endpoints ae ON al.endpoint_id = ae.id
      JOIN projects p ON ae.project_id = p.id
      LEFT JOIN users u ON al.created_by = u.id
      JOIN teams t ON p.team_id = t.id
      JOIN team_members tm ON tm.team_id = t.id
      WHERE ${where}
      ORDER BY al.logged_at DESC
      LIMIT ${limitNum} OFFSET ${offset}
    `;
      logs = await sql(sqlText);
      totalResult = await sql`
        SELECT COUNT(*)::int as count
        FROM api_logs al
        JOIN api_endpoints ae ON al.endpoint_id = ae.id
        JOIN projects p ON ae.project_id = p.id
        JOIN teams t ON p.team_id = t.id
        JOIN team_members tm ON tm.team_id = t.id
        WHERE ${where}
      `;
      stats = await sql`
        SELECT
          COALESCE(ROUND(AVG(al.response_time))::int,0) as avg_response_time,
          COALESCE(ROUND(100.0 * COUNT(*) FILTER (WHERE al.status_code < 400) / NULLIF(COUNT(*)::numeric,0),1),0) as success_rate
        FROM api_logs al
        JOIN api_endpoints ae ON al.endpoint_id = ae.id
        JOIN projects p ON ae.project_id = p.id
        JOIN teams t ON p.team_id = t.id
        JOIN team_members tm ON tm.team_id = t.id
        WHERE ${where}
      `;
    }

    return res.json({
      logs,
      total: totalResult[0]?.count || 0,
      page: pageNum,
      totalPages: Math.ceil((totalResult[0]?.count || 0) / limitNum),
      stats: stats[0] || { avg_response_time: 0, success_rate: 0 },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', async (req, res) => {
  const user = await getCurrentUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  const { endpointId, statusCode, responseTime } = req.body;
  if (!endpointId || statusCode === undefined || responseTime === undefined) {
    return res.status(400).json({ error: 'endpointId,statusCode,responseTime required' });
  }

  const sql = getDb();
  const perm = await sql`
    SELECT tm.role FROM team_members tm
    JOIN projects p ON p.team_id = tm.team_id
    JOIN api_endpoints ae ON ae.project_id = p.id
    WHERE ae.id = ${endpointId} AND tm.user_id = ${user.id}
  `;
  if (!perm[0] || (perm[0].role !== 'owner' && perm[0].role !== 'developer')) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  const [log] = await sql`
    INSERT INTO api_logs (endpoint_id, status_code, response_time, created_by)
    VALUES (${endpointId}, ${statusCode}, ${responseTime}, ${user.id})
    RETURNING *
  `;

  return res.status(201).json({ log });
});

router.patch('/', async (req, res) => {
  const user = await getCurrentUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  const { id, statusCode, responseTime } = req.body;
  if (!id || statusCode === undefined || responseTime === undefined) {
    return res.status(400).json({ error: 'id,statusCode,responseTime required' });
  }

  const sql = getDb();
  const perm = await sql`
    SELECT tm.role FROM team_members tm
    JOIN projects p ON p.team_id = tm.team_id
    JOIN api_endpoints ae ON ae.project_id = p.id
    JOIN api_logs al ON al.endpoint_id = ae.id
    WHERE al.id = ${id} AND tm.user_id = ${user.id}
  `;
  if (!perm[0] || (perm[0].role !== 'owner' && perm[0].role !== 'developer')) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  const [updated] = await sql`
    UPDATE api_logs SET status_code = ${statusCode}, response_time = ${responseTime}
    WHERE id = ${id}
    RETURNING *
  `;

  return res.json({ log: updated });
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
    JOIN api_logs al ON al.endpoint_id = ae.id
    WHERE al.id = ${id} AND tm.user_id = ${user.id}
  `;
  if (!perm[0] || (perm[0].role !== 'owner' && perm[0].role !== 'developer')) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  await sql`DELETE FROM api_logs WHERE id = ${id}`;
  return res.json({ success: true });
});

module.exports = router;