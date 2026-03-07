const { getDb } = require('./db');
const crypto = require('crypto');

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

async function verifyPassword(password, hash) {
  return hashPassword(password) === hash;
}

async function createPasswordHash(password) {
  return hashPassword(password);
}

function encodeBase64(str) {
  return Buffer.from(str).toString('base64');
}

function decodeBase64(str) {
  return Buffer.from(str, 'base64').toString('utf8');
}

async function createSession(userId) {
  const payload = JSON.stringify({ userId, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 });
  return encodeBase64(payload);
}

async function verifySession(token) {
  try {
    const payload = JSON.parse(decodeBase64(token));
    if (payload.exp < Date.now()) return null;
    return { userId: payload.userId };
  } catch {
    return null;
  }
}

async function getCurrentUser(req) {
  const token = req.cookies?.session;
  if (!token) return null;
  const session = await verifySession(token);
  if (!session) return null;
  const sql = getDb();
  const users = await sql`SELECT id, name, email, created_at FROM users WHERE id = ${session.userId}`;
  return users[0] || null;
}

async function getUserTeamRole(userId, teamId) {
  const sql = getDb();
  const members = await sql`SELECT role FROM team_members 
    WHERE user_id = ${userId} AND team_id = ${teamId}`;
  return members[0]?.role || null;
}

module.exports = {
  verifyPassword,
  createPasswordHash,
  createSession,
  verifySession,
  getCurrentUser,
  getUserTeamRole,
};