-- Seed farm locations, cow groups, and a few sample cows.
-- Requires farm_gowshala_01 from scripts/seed.sql

INSERT OR IGNORE INTO farm_locations (id, farm_id, name, code, sort_order) VALUES
  ('loc_main_shed', 'farm_gowshala_01', 'Main Cow Shed', 'MCS', 1),
  ('loc_calf_shed', 'farm_gowshala_01', 'Calf Shed', 'CALF', 2),
  ('loc_milking', 'farm_gowshala_01', 'Milking Area', 'MILK', 3),
  ('loc_ghee', 'farm_gowshala_01', 'Ghee Room', 'GHEE', 4),
  ('loc_feed', 'farm_gowshala_01', 'Feed Storage', 'FEED', 5),
  ('loc_napier_a', 'farm_gowshala_01', 'Napier Field A', 'NAP-A', 6),
  ('loc_napier_b', 'farm_gowshala_01', 'Napier Field B', 'NAP-B', 7),
  ('loc_water', 'farm_gowshala_01', 'Water Tank', 'WATER', 8),
  ('loc_gobar', 'farm_gowshala_01', 'Gobar Area', 'GOBAR', 9);

INSERT OR IGNORE INTO cow_groups (id, farm_id, name, code) VALUES
  ('grp_lactating', 'farm_gowshala_01', 'Lactating', 'LACT'),
  ('grp_pregnant', 'farm_gowshala_01', 'Pregnant', 'PREG'),
  ('grp_dry', 'farm_gowshala_01', 'Dry', 'DRY'),
  ('grp_calves', 'farm_gowshala_01', 'Calves', 'CALF');

INSERT OR IGNORE INTO cows (
  id, farm_id, internal_code, current_tag_number, name, breed, gender,
  status, location_id, lactation_status, pregnancy_status
) VALUES
  ('cow_gauri', 'farm_gowshala_01', 'COW-0001', '438721', 'Gauri', 'Gir', 'FEMALE',
   'ACTIVE', 'loc_main_shed', 'LACTATING', 'OPEN'),
  ('cow_radha', 'farm_gowshala_01', 'COW-0002', '438729', 'Radha', 'Gir', 'FEMALE',
   'ACTIVE', 'loc_main_shed', 'LACTATING', 'PREGNANT'),
  ('cow_lakshmi', 'farm_gowshala_01', 'COW-0003', '438731', 'Lakshmi', 'Sahiwal', 'FEMALE',
   'ACTIVE', 'loc_main_shed', 'LACTATING', 'OPEN');

INSERT OR IGNORE INTO cow_tag_history (id, cow_id, tag_number, is_current) VALUES
  ('tag_gauri_1', 'cow_gauri', '438721', 1),
  ('tag_radha_1', 'cow_radha', '438729', 1),
  ('tag_lakshmi_1', 'cow_lakshmi', '438731', 1);

INSERT OR IGNORE INTO cow_group_members (group_id, cow_id) VALUES
  ('grp_lactating', 'cow_gauri'),
  ('grp_lactating', 'cow_radha'),
  ('grp_lactating', 'cow_lakshmi'),
  ('grp_pregnant', 'cow_radha');
