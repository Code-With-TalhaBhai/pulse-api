import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { getDb } from '@/lib/db'

export async function GET(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const projectId = req.nextUrl.searchParams.get('projectId')

  const sql = getDb()
  let endpoints

  if (projectId) {
    endpoints = await sql`
      SELECT ae.*, p.name as project_name,
        (SELECT COUNT(*)::int FROM api_logs WHERE endpoint_id = ae.id) as total_logs,
        (SELECT COALESCE(ROUND(AVG(response_time))::int, 0) FROM api_logs WHERE endpoint_id = ae.id AND logged_at > NOW() - INTERVAL '24 hours') as avg_response_time_24h,
        (SELECT COALESCE(ROUND(COUNT(*) FILTER (WHERE status_code >= 400)::numeric / NULLIF(COUNT(*)::numeric, 0) * 100, 1), 0)::float FROM api_logs WHERE endpoint_id = ae.id AND logged_at > NOW() - INTERVAL '24 hours') as error_rate_24h
      FROM api_endpoints ae
      JOIN projects p ON ae.project_id = p.id
      WHERE ae.project_id = ${parseInt(projectId)}
      ORDER BY ae.created_at DESC
    `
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
    `
  }

  return NextResponse.json({ endpoints })
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { projectId, name, method, url, expectedResponseTime } = await req.json()
  if (!projectId || !name || !method || !url) {
    return NextResponse.json({ error: 'All fields are required' }, { status: 400 })
  }

  const sql = getDb()
  // check that the user is owner or developer on the team that owns the project
  const roleRows = await sql`
    SELECT tm.role FROM team_members tm
    JOIN projects p ON p.team_id = tm.team_id
    WHERE p.id = ${projectId} AND tm.user_id = ${user.id}
  `
  if (!roleRows[0] || (roleRows[0].role !== 'owner' && roleRows[0].role !== 'developer')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const [endpoint] = await sql`
    INSERT INTO api_endpoints (project_id, name, method, url, expected_response_time) 
    VALUES (${projectId}, ${name}, ${method}, ${url}, ${expectedResponseTime || 200})
    RETURNING *
  `

  return NextResponse.json({ endpoint }, { status: 201 })
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id, name, method, url, expectedResponseTime, status } = await req.json()
  if (!id || !name || !method || !url) {
    return NextResponse.json({ error: 'id,name,method,url required' }, { status: 400 })
  }

  const sql = getDb()
  const perm = await sql`
    SELECT tm.role FROM team_members tm
    JOIN projects p ON p.team_id = tm.team_id
    JOIN api_endpoints ae ON ae.project_id = p.id
    WHERE ae.id = ${id} AND tm.user_id = ${user.id}
  `
  if (!perm[0] || (perm[0].role !== 'owner' && perm[0].role !== 'developer')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const [updated] = await sql`
    UPDATE api_endpoints
    SET name = ${name}, method = ${method}, url = ${url}, expected_response_time = ${expectedResponseTime || 200}, status = ${status || 'active'}
    WHERE id = ${id}
    RETURNING *
  `

  return NextResponse.json({ endpoint: updated })
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await req.json()
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })

  const sql = getDb()
  const perm = await sql`
    SELECT tm.role FROM team_members tm
    JOIN projects p ON p.team_id = tm.team_id
    JOIN api_endpoints ae ON ae.project_id = p.id
    WHERE ae.id = ${id} AND tm.user_id = ${user.id}
  `
  if (!perm[0] || (perm[0].role !== 'owner' && perm[0].role !== 'developer')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  await sql`DELETE FROM api_endpoints WHERE id = ${id}`
  return NextResponse.json({ success: true })
}