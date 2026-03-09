const { getDb } = require('../lib/db');
const { verifyPassword, createSession, createPasswordHash, getCurrentUser } = require('../lib/auth');

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const sql = getDb();
    const users = await sql`SELECT * FROM users WHERE email = ${email}`;
    const user = users[0];

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const valid = await verifyPassword(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = await createSession(user.id);

    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/',
    };
    if (process.env.COOKIE_DOMAIN) {
      // some hosts mistakenly include protocol; strip it if needed
      let dom = process.env.COOKIE_DOMAIN;
      try {
        if (dom.startsWith('http')) {
          dom = new URL(dom).hostname;
        }
      } catch (e) {
        // fall through, we'll just assign whatever was given
      }
      cookieOptions.domain = dom;
    }
    console.log('login setting cookie options', cookieOptions);
    res.cookie('session', token, cookieOptions);

    return res.json({ user: { id: user.id, name: user.name, email: user.email } });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

exports.me = async (req, res) => {
  // auth middleware already ensures req.user exists
  return res.json({ user: req.user });
};

exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const sql = getDb();
    const existing = await sql`SELECT id FROM users WHERE email = ${email}`;
    if (existing.length > 0) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const passwordHash = await createPasswordHash(password);
    const result = await sql`
      INSERT INTO users (name, email, password_hash) 
      VALUES (${name}, ${email}, ${passwordHash}) 
      RETURNING id, name, email
    `;

    const user = result[0];
    const token = await createSession(user.id);

    res.cookie('session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax', // ← fix
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/',
    });

    return res.json({ user });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

exports.logout = (req, res) => {
  // clear with same options used for set
  const clearOpts = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    path: '/',
  };
  if (process.env.COOKIE_DOMAIN) {
    clearOpts.domain = process.env.COOKIE_DOMAIN;
  }
  res.clearCookie('session', clearOpts);
  return res.json({ success: true });
};