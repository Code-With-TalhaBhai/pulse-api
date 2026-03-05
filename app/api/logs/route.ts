import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { getDb } from '@/lib/db'

export async function GET(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = req.nextUrl
  const endpointId = searchParams.get('endpointId')
  const projectId = searchParams.get('projectId')
  const statusFilter = searchParams.get('status')
  const page = parseInt(searchParams.get('page') || '1')
  const limit = parseInt(searchParams.get('limit') || '25')
  const offset = (page - 1) * limit

  const endpointNum: number | null = endpointId ? parseInt(endpointId, 10) : null
  const projectNum: number | null = projectId ? parseInt(projectId, 10) : null

  // convert and validate numeric parameters; return bad request when malformed
  if (endpointId && (endpointNum === null || isNaN(endpointNum))) {
    return NextResponse.json({ error: 'Invalid endpointId' }, { status: 400 })
  }
  if (projectId && (projectNum === null || isNaN(projectNum))) {
    return NextResponse.json({ error: 'Invalid projectId' }, { status: 400 })
  }

  const sql = getDb()

  function buildWhere(base: string) {
    let clause = base
    if (statusFilter === 'error') clause += ' AND al.status_code >= 400'
    else if (statusFilter === 'success') clause += ' AND al.status_code < 400'
    return clause
  }

  interface LogRow {
    id: number
    status_code: number
    response_time: number
    logged_at: string
    endpoint_name: string
    method: string
    url: string
    project_name: string
    created_by_name: string | null
  }

  let logs: LogRow[]
  let totalResult: { count: number }[]
  // stats aggregates
  let stats: { avg_response_time: number; success_rate: number }[] = []

  if (endpointNum !== null) {
    const where = buildWhere(`al.endpoint_id = ${endpointNum}`)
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
      LIMIT ${limit} OFFSET ${offset}
    `
    logs = (await sql(sqlText)) as LogRow[]

    const countSql = `
      SELECT COUNT(*)::int as count FROM api_logs al
      WHERE ${where}
    `
    totalResult = (await sql(countSql)) as { count: number }[]

    const statsSql = `
      SELECT
        COALESCE(ROUND(AVG(response_time))::int,0) as avg_response_time,
        COALESCE(ROUND(COUNT(*) FILTER (WHERE status_code >= 200 AND status_code < 300)::numeric / NULLIF(COUNT(*)::numeric,0) * 100,1),0)::float as success_rate
      FROM api_logs al
      WHERE ${where}
    `
    stats = (await sql(statsSql)) as typeof stats
  } else if (projectNum !== null) {
    const where = buildWhere(`ae.project_id = ${projectNum}`)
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
      LIMIT ${limit} OFFSET ${offset}
    `
    logs = (await sql(sqlText)) as LogRow[]

    const countSql = `
      SELECT COUNT(*)::int as count FROM api_logs al
      JOIN api_endpoints ae ON al.endpoint_id = ae.id
      WHERE ${where}
    `
    totalResult = (await sql(countSql)) as { count: number }[]

    const statsSql = `
      SELECT
        COALESCE(ROUND(AVG(al.response_time))::int,0) as avg_response_time,
        COALESCE(ROUND(COUNT(*) FILTER (WHERE al.status_code >= 200 AND al.status_code < 300)::numeric / NULLIF(COUNT(*)::numeric,0) * 100,1),0)::float as success_rate
      FROM api_logs al
      JOIN api_endpoints ae ON al.endpoint_id = ae.id
      WHERE ${where}
    `
    stats = (await sql(statsSql)) as typeof stats
  } else {
    const where = buildWhere(`tm.user_id = ${user.id}`)
    const sqlText = `
      SELECT al.id, al.status_code, al.response_time, al.logged_at,
             ae.name as endpoint_name, ae.method, ae.url,
             p.name as project_name, u.name as created_by_name
      FROM api_logs al
      JOIN api_endpoints ae ON al.endpoint_id = ae.id
      JOIN projects p ON ae.project_id = p.id
      JOIN teams t ON p.team_id = t.id
      JOIN team_members tm ON tm.team_id = t.id
      LEFT JOIN users u ON al.created_by = u.id
      WHERE ${where}
      ORDER BY al.logged_at DESC
      LIMIT ${limit} OFFSET ${offset}
    `
    logs = (await sql(sqlText)) as LogRow[]

    const countSql = `
      SELECT COUNT(*)::int as count FROM api_logs al
      JOIN api_endpoints ae ON al.endpoint_id = ae.id
      JOIN projects p ON ae.project_id = p.id
      JOIN teams t ON p.team_id = t.id
      JOIN team_members tm ON tm.team_id = t.id
      WHERE ${where}
    `
    totalResult = (await sql(countSql)) as { count: number }[]

    const statsSql = `
      SELECT
        COALESCE(ROUND(AVG(al.response_time))::int,0) as avg_response_time,
        COALESCE(ROUND(COUNT(*) FILTER (WHERE al.status_code >= 200 AND al.status_code < 300)::numeric / NULLIF(COUNT(*)::numeric,0) * 100,1),0)::float as success_rate
      FROM api_logs al
      JOIN api_endpoints ae ON al.endpoint_id = ae.id
      JOIN projects p ON ae.project_id = p.id
      JOIN teams t ON p.team_id = t.id
      JOIN team_members tm ON tm.team_id = t.id
      WHERE ${where}
    `
    stats = (await sql(statsSql)) as typeof stats
  }

  return NextResponse.json({
    logs,
    total: totalResult[0].count,
    page,
    totalPages: Math.ceil(totalResult[0].count / limit),
    stats: stats[0] || { avg_response_time: 0, success_rate: 0 },
  })
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { endpointId, statusCode, responseTime } = await req.json()
  if (!endpointId || statusCode === undefined || responseTime === undefined) {
    return NextResponse.json({ error: 'endpointId, statusCode and responseTime are required' }, { status: 400 })
  }

  const sql = getDb()
  // permission check: owner or developer
  const perm = await sql`
    SELECT tm.role FROM team_members tm
    JOIN projects p ON p.team_id = tm.team_id
    JOIN api_endpoints ae ON ae.project_id = p.id
    WHERE ae.id = ${endpointId} AND tm.user_id = ${user.id}
  `
  if (!perm[0] || (perm[0].role !== 'owner' && perm[0].role !== 'developer')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const [log] = await sql`
    INSERT INTO api_logs (endpoint_id, status_code, response_time, created_by)
    VALUES (${endpointId}, ${statusCode}, ${responseTime}, ${user.id})
    RETURNING *
  `

  return NextResponse.json({ log }, { status: 201 })
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id, statusCode, responseTime } = await req.json()
  if (!id || statusCode === undefined || responseTime === undefined) {
    return NextResponse.json({ error: 'id, statusCode and responseTime required' }, { status: 400 })
  }

  const sql = getDb()
  const perm = await sql`
    SELECT tm.role FROM team_members tm
    JOIN projects p ON p.team_id = tm.team_id
    JOIN api_endpoints ae ON ae.project_id = p.id
    JOIN api_logs al ON al.endpoint_id = ae.id
    WHERE al.id = ${id} AND tm.user_id = ${user.id}
  `
  if (!perm[0] || (perm[0].role !== 'owner' && perm[0].role !== 'developer')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const [updated] = await sql`
    UPDATE api_logs SET status_code = ${statusCode}, response_time = ${responseTime}
    WHERE id = ${id}
    RETURNING *
  `

  return NextResponse.json({ log: updated })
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
    JOIN api_logs al ON al.endpoint_id = ae.id
    WHERE al.id = ${id} AND tm.user_id = ${user.id}
  `
  if (!perm[0] || (perm[0].role !== 'owner' && perm[0].role !== 'developer')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  await sql`DELETE FROM api_logs WHERE id = ${id}`
  return NextResponse.json({ success: true })
}