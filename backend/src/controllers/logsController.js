const { getDb } = require('../lib/db');

exports.listLogs = async (req, res) => {
  const user = req.user;

  const { projectId, endpointId, startDate, endDate } = req.query;
  const sql = getDb();

  // build dynamic WHERE clause with positional params
  const whereClauses = [];
  const params = [];

  if (projectId) {
    whereClauses.push(`ae.project_id = $${params.length + 1}`);
    params.push(projectId);
  } else if (endpointId) {
    whereClauses.push(`ae.id = $${params.length + 1}`);
    params.push(endpointId);
  } else {
    whereClauses.push(`tm.user_id = $${params.length + 1}`);
    params.push(user.id);
  }

  if (startDate) {
    whereClauses.push(`al.logged_at >= $${params.length + 1}`);
    params.push(startDate);
  }
  if (endDate) {
    whereClauses.push(`al.logged_at <= $${params.length + 1}`);
    params.push(endDate);
  }

  const whereSql = whereClauses.length ? 'WHERE ' + whereClauses.join(' AND ') : '';

  const query = `
    SELECT al.*, ae.name as endpoint_name, ae.url as endpoint_url, ae.method as endpoint_method
    FROM api_logs al
    JOIN api_endpoints ae ON ae.id = al.endpoint_id
    JOIN projects p ON p.id = ae.project_id
    JOIN teams t ON t.id = p.team_id
    JOIN team_members tm ON tm.team_id = t.id
    ${whereSql}
    ORDER BY al.logged_at DESC
    LIMIT 1000
  `;

  // debug params
  console.log('logsController params', params, 'isArray', Array.isArray(params));
  // ensure we pass an array to the sql function to avoid driver errors
  const args = Array.isArray(params) ? params : [];
  const logs = await sql(query, args);

  return res.json({ logs });
};

// create a new log entry (requires owner/developer access on associated project)
exports.createLog = async (req, res) => {
  const user = req.user;
  const { endpointId, statusCode, responseTime } = req.body;
  if (!endpointId || statusCode == null || responseTime == null) {
    return res.status(400).json({ error: 'endpointId,statusCode,responseTime required' });
  }

  const sql = getDb();
  // check permission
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
};

// update an existing log entry
exports.updateLog = async (req, res) => {
  const user = req.user;
  const { id, statusCode, responseTime } = req.body;
  if (!id || statusCode == null || responseTime == null) {
    return res.status(400).json({ error: 'id,statusCode,responseTime required' });
  }

  const sql = getDb();
  // verify permission on the endpoint associated with this log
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
    UPDATE api_logs
    SET status_code = ${statusCode}, response_time = ${responseTime}
    WHERE id = ${id}
    RETURNING *
  `;

  return res.json({ log: updated });
};

// delete a log entry
exports.deleteLog = async (req, res) => {
  const user = req.user;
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
};