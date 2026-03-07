const { getCurrentUser } = require('../lib/auth');

module.exports = async function authMiddleware(req, res, next) {
  try {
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