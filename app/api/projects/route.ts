import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { getDb } from '@/lib/db'

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const sql = getDb()
  const projects = await sql`
    SELECT p.id, p.name, p.description, p.created_at, t.name as team_name, t.id as team_id, tm.role as role,
      (SELECT COUNT(*)::int FROM api_endpoints WHERE project_id = p.id) as endpoint_count,
      (SELECT COUNT(*)::int FROM api_endpoints WHERE project_id = p.id AND status = 'active') as active_endpoint_count
    FROM projects p
    JOIN teams t ON p.team_id = t.id
    JOIN team_members tm ON tm.team_id = t.id
    WHERE tm.user_id = ${user.id}
    ORDER BY p.created_at DESC
  `

  return NextResponse.json({ projects })
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { name, description, teamId } = await req.json()
  if (!name || !teamId) {
    return NextResponse.json({ error: 'Name and team are required' }, { status: 400 })
  }

  const sql = getDb()

  // ensure user has permission to create a project on the specified team
  const mem = await sql`
    SELECT role FROM team_members WHERE team_id = ${teamId} AND user_id = ${user.id}
  `
  if (!mem[0] || (mem[0].role !== 'owner' && mem[0].role !== 'developer')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const [project] = await sql`
    INSERT INTO projects (team_id, name, description) 
    VALUES (${teamId}, ${name}, ${description || null})
    RETURNING id, name, description, created_at
  `

  return NextResponse.json({ project }, { status: 201 })
}
