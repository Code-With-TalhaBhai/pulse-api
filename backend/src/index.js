const express = require('express');
const cookieParser = require('cookie-parser');
const dotenv = require('dotenv');

dotenv.config();
const app = express();
const port = process.env.PORT || 3001;

app.use(express.json());
app.use(cookieParser());

// mount routers
app.use('/api/auth', require('./routes/auth'));
app.use('/api/analytics', require('./routes/analytics'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/teams', require('./routes/teams'));
app.use('/api/teams/:teamId/members', require('./routes/teamMembers'));
app.use('/api/projects', require('./routes/projects'));
app.use('/api/endpoints', require('./routes/endpoints'));
app.use('/api/logs', require('./routes/logs'));

app.get('/', (req, res) => {
  res.send('Backend API running');
});

app.listen(port, () => {
  console.log(`Backend server listening on port ${port}`);
});