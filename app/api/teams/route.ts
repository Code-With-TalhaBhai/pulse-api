import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { getDb } from '@/lib/db'

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const sql = getDb()
  const teams = await sql`
    SELECT t.id, t.name, t.created_at, tm.role,
      (SELECT COUNT(*)::int FROM team_members WHERE team_id = t.id) as member_count,
      (SELECT COUNT(*)::int FROM projects WHERE team_id = t.id) as project_count
    FROM teams t
    JOIN team_members tm ON tm.team_id = t.id
    WHERE tm.user_id = ${user.id}
    ORDER BY t.created_at DESC
  `

  return NextResponse.json({ teams })
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { name } = await req.json()
  if (!name) return NextResponse.json({ error: 'Team name is required' }, { status: 400 })

  const sql = getDb()
  const [team] = await sql`
    INSERT INTO teams (name, created_by) VALUES (${name}, ${user.id})
    RETURNING id, name, created_at
  `

  await sql`
    INSERT INTO team_members (team_id, user_id, role) VALUES (${team.id}, ${user.id}, 'owner')
  `

  return NextResponse.json({ team }, { status: 201 })
}
