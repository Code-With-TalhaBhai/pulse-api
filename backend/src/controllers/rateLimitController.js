// placeholder: controllers generally don't handle rate limit logic directly
// actual rate limiter will be middleware; this file exists for potential future
// handlers specific to rate-limit events (e.g. logging, custom responses).

exports.handleRateLimit = (req, res) => {
  res.status(429).json({ error: 'Too many requests' });
};