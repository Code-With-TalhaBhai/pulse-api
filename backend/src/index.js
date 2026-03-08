const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const dotenv = require('dotenv');

// custom middleware
const rateLimiter = require('./middlewares/rateLimiter');

dotenv.config();
const app = express();
const port = process.env.PORT || 3001;

// allow frontend to call us; origin can be configured via env in production
const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean)
  : ['http://localhost:3000'];

console.log('CORS allowed origins:', allowedOrigins);
console.log('COOKIE_DOMAIN:', process.env.COOKIE_DOMAIN);
app.use(
  cors({
    origin: (origin, callback) => {
      // allow requests with no origin (e.g. mobile apps, curl)
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      callback(new Error('CORS not allowed by origin'));
    },
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());
// apply rate limiting globally
app.use(rateLimiter);

// mount routers
app.use('/api/auth', require('./routes/auth'));
app.use('/api/analytics', require('./routes/analytics'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/teams', require('./routes/teams'));
// only match numeric teamId values; non‑digits will 404 before hitting controller
app.use('/api/teams/:teamId(\\d+)/members', require('./routes/teamMembers'));
app.use('/api/projects', require('./routes/projects'));
app.use('/api/endpoints', require('./routes/endpoints'));
app.use('/api/logs', require('./routes/logs'));

app.get('/', (req, res) => {
  res.send('Backend API running');
});

// generic error handler to catch unexpected errors and log them
app.use((err, req, res, next) => {
  console.error('Unhandled error in express:', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(port, () => {
  console.log(`Backend server listening on port ${port}`);
});