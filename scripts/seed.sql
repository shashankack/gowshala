-- Foundation seed for Gowshala (idempotent).
-- Safe for local and remote. Does not create login users.
-- Create an admin with: pnpm db:create-admin -- you@farm.com --remote

INSERT OR IGNORE INTO farms (id, name, timezone, expense_custom_allowed) VALUES
  ('farm_gowshala_01', 'Gowshala', 'Asia/Kolkata', 1);

INSERT OR IGNORE INTO roles (id, code, name, description) VALUES
  ('role_admin', 'ADMIN', 'Admin', 'Full system access'),
  ('role_supervisor', 'SUPERVISOR', 'Supervisor', 'Operational oversight'),
  ('role_employee', 'EMPLOYEE', 'Employee', 'Task execution'),
  ('role_guest', 'GUEST', 'Guest', 'Read-only public views');

INSERT OR IGNORE INTO permissions (id, code, name) VALUES
  ('perm_cow_read', 'cow.read', 'Read cows'),
  ('perm_cow_create', 'cow.create', 'Create cows'),
  ('perm_cow_update', 'cow.update', 'Update cows'),
  ('perm_cow_archive', 'cow.archive', 'Archive cows'),
  ('perm_employee_read', 'employee.read', 'Read employees'),
  ('perm_employee_create', 'employee.create', 'Create employees'),
  ('perm_employee_update', 'employee.update', 'Update employees'),
  ('perm_employee_deactivate', 'employee.deactivate', 'Deactivate employees'),
  ('perm_task_category_read', 'task_category.read', 'Read task categories'),
  ('perm_task_category_manage', 'task_category.manage', 'Manage task categories'),
  ('perm_task_template_read', 'task_template.read', 'Read task templates'),
  ('perm_task_template_create', 'task_template.create', 'Create task templates'),
  ('perm_task_template_update', 'task_template.update', 'Update task templates'),
  ('perm_task_template_archive', 'task_template.archive', 'Archive task templates'),
  ('perm_task_instance_read', 'task_instance.read', 'Read task instances'),
  ('perm_task_assign', 'task.assign', 'Assign tasks'),
  ('perm_task_start', 'task.start', 'Start tasks'),
  ('perm_task_complete', 'task.complete', 'Complete tasks'),
  ('perm_task_verify', 'task.verify', 'Verify tasks'),
  ('perm_task_cancel', 'task.cancel', 'Cancel tasks'),
  ('perm_proof_create', 'proof.create', 'Create proof'),
  ('perm_proof_read', 'proof.read', 'Read proof'),
  ('perm_milk_read', 'milk.read', 'Read milk'),
  ('perm_milk_create', 'milk.create', 'Create milk entries'),
  ('perm_milk_correct', 'milk.correct', 'Correct milk entries'),
  ('perm_expense_read', 'expense.read', 'Read expenses'),
  ('perm_expense_create', 'expense.create', 'Create expenses'),
  ('perm_expense_approve', 'expense.approve', 'Approve expenses'),
  ('perm_expense_reject', 'expense.reject', 'Reject expenses'),
  ('perm_request_read', 'request.read', 'Read requests'),
  ('perm_request_create', 'request.create', 'Create requests'),
  ('perm_request_approve', 'request.approve', 'Approve requests'),
  ('perm_request_reject', 'request.reject', 'Reject requests'),
  ('perm_report_read', 'report.read', 'Read reports'),
  ('perm_audit_read', 'audit.read', 'Read audit log'),
  ('perm_settings_manage', 'settings.manage', 'Manage settings');

-- ADMIN gets every permission
INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
SELECT 'role_admin', id FROM permissions;

-- SUPERVISOR (matches DEFAULT_ROLE_PERMISSIONS)
INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES
  ('role_supervisor', 'perm_cow_read'),
  ('role_supervisor', 'perm_employee_read'),
  ('role_supervisor', 'perm_task_category_read'),
  ('role_supervisor', 'perm_task_template_read'),
  ('role_supervisor', 'perm_task_instance_read'),
  ('role_supervisor', 'perm_task_assign'),
  ('role_supervisor', 'perm_task_verify'),
  ('role_supervisor', 'perm_proof_read'),
  ('role_supervisor', 'perm_milk_read'),
  ('role_supervisor', 'perm_milk_create'),
  ('role_supervisor', 'perm_expense_read'),
  ('role_supervisor', 'perm_expense_approve'),
  ('role_supervisor', 'perm_expense_reject'),
  ('role_supervisor', 'perm_request_read'),
  ('role_supervisor', 'perm_request_approve'),
  ('role_supervisor', 'perm_request_reject'),
  ('role_supervisor', 'perm_report_read');

-- EMPLOYEE
INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES
  ('role_employee', 'perm_cow_read'),
  ('role_employee', 'perm_task_instance_read'),
  ('role_employee', 'perm_task_start'),
  ('role_employee', 'perm_task_complete'),
  ('role_employee', 'perm_proof_create'),
  ('role_employee', 'perm_milk_create'),
  ('role_employee', 'perm_expense_create'),
  ('role_employee', 'perm_request_create');

-- GUEST
INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES
  ('role_guest', 'perm_cow_read'),
  ('role_guest', 'perm_report_read');
