import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { getDb } from '@/lib/db'

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const sql = getDb()

  const [totalEndpoints] = await sql`
    SELECT COUNT(*)::int as count FROM api_endpoints ae
    JOIN projects p ON ae.project_id = p.id
    JOIN teams t ON p.team_id = t.id
    JOIN team_members tm ON tm.team_id = t.id
    WHERE tm.user_id = ${user.id}
  `

  const [activeEndpoints] = await sql`
    SELECT COUNT(*)::int as count FROM api_endpoints ae
    JOIN projects p ON ae.project_id = p.id
    JOIN teams t ON p.team_id = t.id
    JOIN team_members tm ON tm.team_id = t.id
    WHERE tm.user_id = ${user.id} AND ae.status = 'active'
  `

  const [avgResponseTime] = await sql`
    SELECT COALESCE(ROUND(AVG(al.response_time))::int, 0) as avg_ms
    FROM api_logs al
    JOIN api_endpoints ae ON al.endpoint_id = ae.id
    JOIN projects p ON ae.project_id = p.id
    JOIN teams t ON p.team_id = t.id
    JOIN team_members tm ON tm.team_id = t.id
    WHERE tm.user_id = ${user.id}
    AND al.logged_at > NOW() - INTERVAL '24 hours'
  `

  const [errorRate] = await sql`
    SELECT 
      COALESCE(
        ROUND(
          COUNT(*) FILTER (WHERE al.status_code >= 400)::numeric / 
          NULLIF(COUNT(*)::numeric, 0) * 100, 1
        ), 0
      )::float as rate
    FROM api_logs al
    JOIN api_endpoints ae ON al.endpoint_id = ae.id
    JOIN projects p ON ae.project_id = p.id
    JOIN teams t ON p.team_id = t.id
    JOIN team_members tm ON tm.team_id = t.id
    WHERE tm.user_id = ${user.id}
    AND al.logged_at > NOW() - INTERVAL '24 hours'
  `

  const [totalRequests] = await sql`
    SELECT COUNT(*)::int as count 
    FROM api_logs al
    JOIN api_endpoints ae ON al.endpoint_id = ae.id
    JOIN projects p ON ae.project_id = p.id
    JOIN teams t ON p.team_id = t.id
    JOIN team_members tm ON tm.team_id = t.id
    WHERE tm.user_id = ${user.id}
    AND al.logged_at > NOW() - INTERVAL '24 hours'
  `

  const [teamCount] = await sql`
    SELECT COUNT(DISTINCT tm2.user_id)::int as count
    FROM team_members tm
    JOIN team_members tm2 ON tm2.team_id = tm.team_id
    WHERE tm.user_id = ${user.id}
  `

  const recentLogs = await sql`
    SELECT al.id, al.status_code, al.response_time, al.logged_at,
           ae.name as endpoint_name, ae.method, ae.url,
           p.name as project_name
    FROM api_logs al
    JOIN api_endpoints ae ON al.endpoint_id = ae.id
    JOIN projects p ON ae.project_id = p.id
    JOIN teams t ON p.team_id = t.id
    JOIN team_members tm ON tm.team_id = t.id
    WHERE tm.user_id = ${user.id}
    ORDER BY al.logged_at DESC
    LIMIT 10
  `

  return NextResponse.json({
    totalEndpoints: totalEndpoints.count,
    activeEndpoints: activeEndpoints.count,
    avgResponseTime: avgResponseTime.avg_ms,
    errorRate: errorRate.rate,
    totalRequests: totalRequests.count,
    teamMembers: teamCount.count,
    recentLogs,
  })
}
