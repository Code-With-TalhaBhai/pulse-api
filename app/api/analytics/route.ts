import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { getDb } from '@/lib/db'

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const sql = getDb()

  // Response time trend - daily avg over 30 days
  const responseTimeTrend = await sql`
    SELECT 
      DATE(al.logged_at) as date,
      ROUND(AVG(al.response_time))::int as avg_response_time,
      COUNT(*)::int as request_count,
      COUNT(*) FILTER (WHERE al.status_code >= 400)::int as error_count
    FROM api_logs al
    JOIN api_endpoints ae ON al.endpoint_id = ae.id
    JOIN projects p ON ae.project_id = p.id
    JOIN teams t ON p.team_id = t.id
    JOIN team_members tm ON tm.team_id = t.id
    WHERE tm.user_id = ${user.id}
    AND al.logged_at > NOW() - INTERVAL '30 days'
    GROUP BY DATE(al.logged_at)
    ORDER BY date ASC
  `

  // Status code distribution
  const statusDistribution = await sql`
    SELECT 
      CASE 
        WHEN al.status_code >= 200 AND al.status_code < 300 THEN '2xx Success'
        WHEN al.status_code >= 300 AND al.status_code < 400 THEN '3xx Redirect'
        WHEN al.status_code >= 400 AND al.status_code < 500 THEN '4xx Client Error'
        WHEN al.status_code >= 500 THEN '5xx Server Error'
        ELSE 'Other'
      END as category,
      COUNT(*)::int as count
    FROM api_logs al
    JOIN api_endpoints ae ON al.endpoint_id = ae.id
    JOIN projects p ON ae.project_id = p.id
    JOIN teams t ON p.team_id = t.id
    JOIN team_members tm ON tm.team_id = t.id
    WHERE tm.user_id = ${user.id}
    AND al.logged_at > NOW() - INTERVAL '30 days'
    GROUP BY category
    ORDER BY category
  `

  // Top endpoints by request count
  const topEndpoints = await sql`
    SELECT 
      ae.name, ae.method, ae.url, p.name as project_name,
      COUNT(*)::int as total_requests,
      ROUND(AVG(al.response_time))::int as avg_response_time,
      COALESCE(ROUND(COUNT(*) FILTER (WHERE al.status_code >= 400)::numeric / NULLIF(COUNT(*)::numeric, 0) * 100, 1), 0)::float as error_rate
    FROM api_logs al
    JOIN api_endpoints ae ON al.endpoint_id = ae.id
    JOIN projects p ON ae.project_id = p.id
    JOIN teams t ON p.team_id = t.id
    JOIN team_members tm ON tm.team_id = t.id
    WHERE tm.user_id = ${user.id}
    AND al.logged_at > NOW() - INTERVAL '30 days'
    GROUP BY ae.id, ae.name, ae.method, ae.url, p.name
    ORDER BY total_requests DESC
    LIMIT 10
  `

  // Per-project breakdown
  const projectBreakdown = await sql`
    SELECT 
      p.name as project_name,
      COUNT(*)::int as total_requests,
      ROUND(AVG(al.response_time))::int as avg_response_time,
      COALESCE(ROUND(COUNT(*) FILTER (WHERE al.status_code >= 400)::numeric / NULLIF(COUNT(*)::numeric, 0) * 100, 1), 0)::float as error_rate
    FROM api_logs al
    JOIN api_endpoints ae ON al.endpoint_id = ae.id
    JOIN projects p ON ae.project_id = p.id
    JOIN teams t ON p.team_id = t.id
    JOIN team_members tm ON tm.team_id = t.id
    WHERE tm.user_id = ${user.id}
    AND al.logged_at > NOW() - INTERVAL '30 days'
    GROUP BY p.id, p.name
    ORDER BY total_requests DESC
  `

  return NextResponse.json({
    responseTimeTrend,
    statusDistribution,
    topEndpoints,
    projectBreakdown,
  })
}
