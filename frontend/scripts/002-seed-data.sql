-- Seed demo user (password: demo123)
-- SHA-256 hash of 'demo123'
INSERT INTO users (name, email, password_hash) VALUES 
  ('Alex Morgan', 'alex@pulseapi.com', 'b5ce0843deab9be09e4684f5b220dcb41a7e05e245d0bba92b30e453c28e51b2')
ON CONFLICT (email) DO NOTHING;

-- Create a team for the demo user
INSERT INTO teams (name, created_by) VALUES 
  ('PulseAPI Core', (SELECT id FROM users WHERE email = 'alex@pulseapi.com'))
ON CONFLICT DO NOTHING;

-- Add user as owner of team
INSERT INTO team_members (team_id, user_id, role) VALUES 
  ((SELECT id FROM teams WHERE name = 'PulseAPI Core'), (SELECT id FROM users WHERE email = 'alex@pulseapi.com'), 'owner')
ON CONFLICT (team_id, user_id) DO NOTHING;

-- Add a second team member (developer)
INSERT INTO users (name, email, password_hash) VALUES 
  ('Jordan Lee', 'jordan@pulseapi.com', 'b5ce0843deab9be09e4684f5b220dcb41a7e05e245d0bba92b30e453c28e51b2')
ON CONFLICT (email) DO NOTHING;

INSERT INTO team_members (team_id, user_id, role) VALUES 
  ((SELECT id FROM teams WHERE name = 'PulseAPI Core'), (SELECT id FROM users WHERE email = 'jordan@pulseapi.com'), 'developer')
ON CONFLICT (team_id, user_id) DO NOTHING;

-- Add a viewer
INSERT INTO users (name, email, password_hash) VALUES 
  ('Sam Rivera', 'sam@pulseapi.com', 'b5ce0843deab9be09e4684f5b220dcb41a7e05e245d0bba92b30e453c28e51b2')
ON CONFLICT (email) DO NOTHING;

INSERT INTO team_members (team_id, user_id, role) VALUES 
  ((SELECT id FROM teams WHERE name = 'PulseAPI Core'), (SELECT id FROM users WHERE email = 'sam@pulseapi.com'), 'viewer')
ON CONFLICT (team_id, user_id) DO NOTHING;

-- Create projects
INSERT INTO projects (team_id, name, description) VALUES 
  ((SELECT id FROM teams WHERE name = 'PulseAPI Core'), 'Payment Gateway', 'Stripe payment integration APIs'),
  ((SELECT id FROM teams WHERE name = 'PulseAPI Core'), 'User Service', 'User authentication and profile APIs'),
  ((SELECT id FROM teams WHERE name = 'PulseAPI Core'), 'Notification Hub', 'Email & push notification APIs');

-- Create API endpoints for Payment Gateway
INSERT INTO api_endpoints (project_id, name, method, url, expected_response_time, status) VALUES 
  ((SELECT id FROM projects WHERE name = 'Payment Gateway'), 'Create Payment', 'POST', 'https://api.stripe.com/v1/payments', 300, 'active'),
  ((SELECT id FROM projects WHERE name = 'Payment Gateway'), 'Get Payment Status', 'GET', 'https://api.stripe.com/v1/payments/:id', 150, 'active'),
  ((SELECT id FROM projects WHERE name = 'Payment Gateway'), 'Refund Payment', 'POST', 'https://api.stripe.com/v1/refunds', 350, 'active'),
  ((SELECT id FROM projects WHERE name = 'Payment Gateway'), 'List Transactions', 'GET', 'https://api.stripe.com/v1/transactions', 200, 'active');

-- Create API endpoints for User Service
INSERT INTO api_endpoints (project_id, name, method, url, expected_response_time, status) VALUES 
  ((SELECT id FROM projects WHERE name = 'User Service'), 'Register User', 'POST', 'https://api.example.com/auth/register', 250, 'active'),
  ((SELECT id FROM projects WHERE name = 'User Service'), 'Login', 'POST', 'https://api.example.com/auth/login', 200, 'active'),
  ((SELECT id FROM projects WHERE name = 'User Service'), 'Get Profile', 'GET', 'https://api.example.com/users/profile', 100, 'active'),
  ((SELECT id FROM projects WHERE name = 'User Service'), 'Update Profile', 'PUT', 'https://api.example.com/users/profile', 180, 'inactive');

-- Create API endpoints for Notification Hub
INSERT INTO api_endpoints (project_id, name, method, url, expected_response_time, status) VALUES 
  ((SELECT id FROM projects WHERE name = 'Notification Hub'), 'Send Email', 'POST', 'https://api.sendgrid.com/v3/mail/send', 400, 'active'),
  ((SELECT id FROM projects WHERE name = 'Notification Hub'), 'Send Push', 'POST', 'https://fcm.googleapis.com/v1/send', 300, 'active'),
  ((SELECT id FROM projects WHERE name = 'Notification Hub'), 'Get Templates', 'GET', 'https://api.sendgrid.com/v3/templates', 150, 'active');

-- Seed API logs for the last 30 days
-- Payment Gateway endpoints logs
INSERT INTO api_logs (endpoint_id, status_code, response_time, logged_at, created_by)
SELECT 
  e.id,
  CASE WHEN random() < 0.85 THEN 200 
       WHEN random() < 0.5 THEN 201
       WHEN random() < 0.7 THEN 400 
       WHEN random() < 0.85 THEN 404
       ELSE 500 END,
  (e.expected_response_time * (0.5 + random() * 1.5))::int,
  NOW() - (random() * 30 || ' days')::interval,
  (SELECT id FROM users WHERE email = 'alex@pulseapi.com')
FROM api_endpoints e
CROSS JOIN generate_series(1, 50) AS s
WHERE e.project_id = (SELECT id FROM projects WHERE name = 'Payment Gateway');

-- User Service endpoints logs
INSERT INTO api_logs (endpoint_id, status_code, response_time, logged_at, created_by)
SELECT 
  e.id,
  CASE WHEN random() < 0.9 THEN 200 
       WHEN random() < 0.6 THEN 201
       WHEN random() < 0.8 THEN 401 
       ELSE 500 END,
  (e.expected_response_time * (0.4 + random() * 1.2))::int,
  NOW() - (random() * 30 || ' days')::interval,
  (SELECT id FROM users WHERE email = 'jordan@pulseapi.com')
FROM api_endpoints e
CROSS JOIN generate_series(1, 40) AS s
WHERE e.project_id = (SELECT id FROM projects WHERE name = 'User Service');

-- Notification Hub endpoints logs
INSERT INTO api_logs (endpoint_id, status_code, response_time, logged_at, created_by)
SELECT 
  e.id,
  CASE WHEN random() < 0.8 THEN 200 
       WHEN random() < 0.4 THEN 202
       WHEN random() < 0.7 THEN 429 
       ELSE 503 END,
  (e.expected_response_time * (0.6 + random() * 2.0))::int,
  NOW() - (random() * 30 || ' days')::interval,
  (SELECT id FROM users WHERE email = 'alex@pulseapi.com')
FROM api_endpoints e
CROSS JOIN generate_series(1, 35) AS s
WHERE e.project_id = (SELECT id FROM projects WHERE name = 'Notification Hub');
