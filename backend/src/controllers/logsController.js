const { getDb } = require('../lib/db');

exports.listLogs = async (req, res) => {
  const user = req.user;

  const { projectId, endpointId, startDate, endDate } = req.query;
  const sql = getDb();

  let where = [];
  let params = [];

  if (projectId) {
    where.push("ae.project_id = $1");
    params.push(projectId);
  } else if (endpointId) {
    where.push("ae.id = $1");
    params.push(endpointId);
  } else {
    where.push("tm.user_id = $1");
    params.push(user.id);
  }

  if (startDate) {
    where.push("al.logged_at >= $" + (params.length + 1));
    params.push(startDate);
  }
  if (endDate) {
    where.push("al.logged_at <= $" + (params.length + 1));
    params.push(endDate);
  }

  const logs = await sql`
    SELECT al.*, ae.name as endpoint_name, ae.url as endpoint_url, ae.method as endpoint_method
    FROM api_logs al
    JOIN api_endpoints ae ON ae.id = al.endpoint_id
    JOIN projects p ON p.id = ae.project_id
    JOIN teams t ON t.id = p.team_id
    JOIN team_members tm ON tm.team_id = t.id
    WHERE ${sql.join(where, ' AND ')}
    ORDER BY al.logged_at DESC
    LIMIT 1000
  `(...params);

  return res.json({ logs });
};