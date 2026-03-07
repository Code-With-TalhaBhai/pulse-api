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