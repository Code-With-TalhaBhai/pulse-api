import { cookies } from 'next/headers'
import { getDb } from './db'

const ENCODER = new TextEncoder()

async function hashPassword(password: string): Promise<string> {
  const data = ENCODER.encode(password)
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('')
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  const passwordHash = await hashPassword(password)
  return passwordHash === hash
}

export async function createPasswordHash(password: string): Promise<string> {
  return hashPassword(password)
}

function encodeBase64(str: string): string {
  return btoa(str)
}

function decodeBase64(str: string): string {
  return atob(str)
}

export async function createSession(userId: number): Promise<string> {
  const payload = JSON.stringify({ userId, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 })
  return encodeBase64(payload)
}

export async function verifySession(token: string): Promise<{ userId: number } | null> {
  try {
    const payload = JSON.parse(decodeBase64(token))
    if (payload.exp < Date.now()) return null
    return { userId: payload.userId }
  } catch {
    return null
  }
}

export async function getCurrentUser() {
  const cookieStore = await cookies()
  const token = cookieStore.get('session')?.value
  if (!token) return null

  const session = await verifySession(token)
  if (!session) return null

  const sql = getDb()
  const users = await sql`SELECT id, name, email, created_at FROM users WHERE id = ${session.userId}`
  return users[0] || null
}

export async function getUserTeamRole(userId: number, teamId: number): Promise<string | null> {
  const sql = getDb()
  const members = await sql`
    SELECT role FROM team_members 
    WHERE user_id = ${userId} AND team_id = ${teamId}
  `
  return members[0]?.role || null
}
