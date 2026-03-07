const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const dotenv = require('dotenv');

// custom middleware
const rateLimiter = require('./middlewares/rateLimiter');

dotenv.config();
const app = express();
const port = process.env.PORT || 3001;

// allow frontend to call us (adjust origin in production as needed)
app.use(cors({ origin: ['http://localhost:3000','https://pulse-api-frontend.vercel.app/'], credentials: true }));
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

app.listen(port, () => {
  console.log(`Backend server listening on port ${port}`);
});