-- Task categories + one daily template assigned to EMP001 (user_employee_01)

INSERT OR IGNORE INTO task_categories (id, farm_id, code, name, sort_order) VALUES
  ('tcat_milking', 'farm_gowshala_01', 'MILKING', 'Milking', 1),
  ('tcat_feeding', 'farm_gowshala_01', 'FEEDING', 'Feeding', 2),
  ('tcat_shed', 'farm_gowshala_01', 'SHED', 'Shed Cleaning', 3),
  ('tcat_gobar', 'farm_gowshala_01', 'GOBAR', 'Gobar / Waste', 4),
  ('tcat_general', 'farm_gowshala_01', 'GENERAL', 'General Farm Work', 5);

INSERT OR IGNORE INTO task_templates (
  id, farm_id, category_id, name, description, instructions, is_active, current_version_id
) VALUES (
  'ttpl_morning_feed',
  'farm_gowshala_01',
  'tcat_feeding',
  'Morning Feed',
  'Daily morning feeding',
  'Feed all cows in the main shed. Check water troughs.',
  1,
  'ttver_morning_feed_1'
);

INSERT OR IGNORE INTO task_template_versions (
  id, template_id, version_number, name, category_id, category_name, instructions,
  scope_type, assignee_type, assignee_id, proof_type, proof_min_seconds, proof_max_seconds
) VALUES (
  'ttver_morning_feed_1',
  'ttpl_morning_feed',
  1,
  'Morning Feed',
  'tcat_feeding',
  'Feeding',
  'Feed all cows in the main shed. Check water troughs.',
  'GENERAL',
  'USER',
  'user_employee_01',
  'NONE',
  5,
  10
);

INSERT OR IGNORE INTO task_schedule_rules (
  id, template_id, schedule_type, window_start, window_end, start_date, grace_minutes, is_active
) VALUES (
  'tsched_morning_feed',
  'ttpl_morning_feed',
  'DAILY',
  '07:00',
  '08:00',
  '2026-01-01',
  15,
  1
);

INSERT OR IGNORE INTO task_templates (
  id, farm_id, category_id, name, description, instructions, is_active, current_version_id
) VALUES (
  'ttpl_shed_clean',
  'farm_gowshala_01',
  'tcat_shed',
  'Clean Main Shed',
  'Morning shed cleaning',
  'Sweep and clear gobar from main shed floor.',
  1,
  'ttver_shed_clean_1'
);

INSERT OR IGNORE INTO task_template_versions (
  id, template_id, version_number, name, category_id, category_name, instructions,
  scope_type, assignee_type, assignee_id, proof_type, proof_min_seconds, proof_max_seconds
) VALUES (
  'ttver_shed_clean_1',
  'ttpl_shed_clean',
  1,
  'Clean Main Shed',
  'tcat_shed',
  'Shed Cleaning',
  'Sweep and clear gobar from main shed floor.',
  'GENERAL',
  'USER',
  'user_employee_01',
  'VIDEO',
  5,
  10
);

INSERT OR IGNORE INTO task_schedule_rules (
  id, template_id, schedule_type, window_start, window_end, start_date, grace_minutes, is_active
) VALUES (
  'tsched_shed_clean',
  'ttpl_shed_clean',
  'DAILY',
  '06:00',
  '07:00',
  '2026-01-01',
  15,
  1
);
