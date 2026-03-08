const { getCurrentUser } = require('../lib/auth');

module.exports = async function authMiddleware(req, res, next) {
  // let CORS preflight pass without auth checks
  if (req.method === 'OPTIONS') return next();

  try {
    // debug: show cookies when auth is checked
    console.log('auth middleware cookies:', req.cookies, 'header cookie:', req.headers.cookie);
    const user = await getCurrentUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    // attach user object to request for downstream handlers
    req.user = user;
    next();
  } catch (err) {
    console.error('auth middleware error', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};