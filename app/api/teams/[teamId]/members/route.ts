import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser, getUserTeamRole } from '@/lib/auth'
import { getDb } from '@/lib/db'

export async function GET(req: NextRequest, { params }: { params: Promise<{ teamId: string }> }) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { teamId } = await params
  const sql = getDb()

  // require that requester is a member of the team
  const check = await sql`
    SELECT id FROM team_members WHERE team_id = ${parseInt(teamId)} AND user_id = ${user.id}
  `
  if (check.length === 0) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const members = await sql`
    SELECT tm.id, tm.role, tm.created_at, u.id as user_id, u.name, u.email
    FROM team_members tm
    JOIN users u ON u.id = tm.user_id
    WHERE tm.team_id = ${parseInt(teamId)}
    ORDER BY tm.created_at ASC
  `

  return NextResponse.json({ members })
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ teamId: string }> }) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { teamId } = await params
  const role = await getUserTeamRole(user.id, parseInt(teamId))
  if (role !== 'owner') {
    return NextResponse.json({ error: 'Only owners can add members' }, { status: 403 })
  }

  const { email, memberRole } = await req.json()
  if (!email || !memberRole) {
    return NextResponse.json({ error: 'Email and role are required' }, { status: 400 })
  }

  const sql = getDb()
  const users = await sql`SELECT id FROM users WHERE email = ${email}`
  if (users.length === 0) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 })
  }

  const existing = await sql`
    SELECT id FROM team_members WHERE team_id = ${parseInt(teamId)} AND user_id = ${users[0].id}
  `
  if (existing.length > 0) {
    return NextResponse.json({ error: 'User is already a team member' }, { status: 409 })
  }

  await sql`
    INSERT INTO team_members (team_id, user_id, role) 
    VALUES (${parseInt(teamId)}, ${users[0].id}, ${memberRole})
  `

  return NextResponse.json({ success: true }, { status: 201 })
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ teamId: string }> }) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { teamId } = await params

  const role = await getUserTeamRole(user.id, parseInt(teamId))
  if (role !== 'owner') {
    return NextResponse.json({ error: 'Only owners can update members' }, { status: 403 })
  }

  const { memberId, newRole } = await req.json()
  if (!memberId || !newRole) {
    return NextResponse.json({ error: 'memberId and newRole required' }, { status: 400 })
  }

  await sql`
    UPDATE team_members SET role = ${newRole} WHERE id = ${memberId} AND team_id = ${parseInt(teamId)}
  `

  return NextResponse.json({ success: true })
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ teamId: string }> }) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { teamId } = await params

  const role = await getUserTeamRole(user.id, parseInt(teamId))
  if (role !== 'owner') {
    return NextResponse.json({ error: 'Only owners can remove members' }, { status: 403 })
  }

  const { memberId } = await req.json()
  if (!memberId) return NextResponse.json({ error: 'memberId required' }, { status: 400 })

  const sql = getDb()

  // don't allow an owner to delete themselves
  const selfCheck = await sql`
    SELECT user_id FROM team_members WHERE id = ${memberId} AND team_id = ${parseInt(teamId)}
  `
  if (selfCheck[0]?.user_id === user.id) {
    return NextResponse.json({ error: 'Cannot remove yourself' }, { status: 400 })
  }

  await sql`
    DELETE FROM team_members WHERE id = ${memberId} AND team_id = ${parseInt(teamId)}
  `

  return NextResponse.json({ success: true })
}