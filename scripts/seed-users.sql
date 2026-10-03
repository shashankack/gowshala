-- LOCAL / DEV demo users only. Do not use on production.
-- Prefer: pnpm db:create-admin -- you@farm.com --remote
--
-- Demo logins:
--   Admin:    admin@gowshala.local / Admin123!
--   Employee: EMP001 / PIN 123456

INSERT OR IGNORE INTO users (id, email, phone, display_name, password_hash, pin_hash, is_active)
VALUES (
  'user_admin_01',
  'admin@gowshala.local',
  NULL,
  'Farm Admin',
  'hFdEdvHLwswCisjkUAxSOw==:L4stIYcrNQ3ZAh9K6/2RI4U+e7WI/s3lRM3/ooZjUNk=',
  NULL,
  1
);

INSERT OR IGNORE INTO users (id, email, phone, display_name, password_hash, pin_hash, is_active)
VALUES (
  'user_employee_01',
  NULL,
  '9876543210',
  'Ramesh',
  NULL,
  'NVOZVGSiB7Ug6J6ijOs5Fw==:+iyyN2rhnEGaoooY6dVPKl1QUQYUyc7SyF6PzBFThHo=',
  1
);

INSERT OR IGNORE INTO employee_profiles (
  id, user_id, farm_id, employee_code, team, employment_status
) VALUES (
  'emp_profile_01',
  'user_employee_01',
  'farm_gowshala_01',
  'EMP001',
  'Milking',
  'ACTIVE'
);

INSERT OR IGNORE INTO user_roles (user_id, role_id) VALUES
  ('user_admin_01', 'role_admin'),
  ('user_employee_01', 'role_employee');
