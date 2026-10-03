-- Default finance lookups for farm_gowshala_01 (idempotent).
-- Requires farms + migrations through 0006/0008 (expense_categories, request_types).

INSERT OR IGNORE INTO expense_categories (id, farm_id, code, name, is_active, sort_order) VALUES
  ('ecat_feed', 'farm_gowshala_01', 'FEED', 'Feed', 1, 1),
  ('ecat_veterinary', 'farm_gowshala_01', 'VETERINARY', 'Veterinary', 1, 2),
  ('ecat_diesel', 'farm_gowshala_01', 'DIESEL', 'Diesel', 1, 3),
  ('ecat_maintenance', 'farm_gowshala_01', 'MAINTENANCE', 'Maintenance', 1, 4),
  ('ecat_transport', 'farm_gowshala_01', 'TRANSPORT', 'Transport', 1, 5),
  ('ecat_equipment', 'farm_gowshala_01', 'EQUIPMENT', 'Equipment', 1, 6),
  ('ecat_other', 'farm_gowshala_01', 'OTHER', 'Other', 1, 7);

INSERT OR IGNORE INTO request_types (id, farm_id, code, name, is_active, sort_order) VALUES
  ('rtype_purchase', 'farm_gowshala_01', 'PURCHASE', 'Purchase', 1, 1),
  ('rtype_medicine', 'farm_gowshala_01', 'MEDICINE', 'Medicine', 1, 2),
  ('rtype_repair', 'farm_gowshala_01', 'REPAIR', 'Repair', 1, 3),
  ('rtype_equipment', 'farm_gowshala_01', 'EQUIPMENT', 'Equipment', 1, 4),
  ('rtype_cash_advance', 'farm_gowshala_01', 'CASH_ADVANCE', 'Cash advance', 1, 5),
  ('rtype_transport', 'farm_gowshala_01', 'TRANSPORT', 'Transport', 1, 6),
  ('rtype_leave', 'farm_gowshala_01', 'LEAVE', 'Leave', 1, 7),
  ('rtype_material', 'farm_gowshala_01', 'MATERIAL', 'Material', 1, 8),
  ('rtype_other', 'farm_gowshala_01', 'OTHER', 'Other', 1, 9);
