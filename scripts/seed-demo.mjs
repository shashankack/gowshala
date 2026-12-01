#!/usr/bin/env node
/**
 * Demo dataset for Gowshala: 4 staff (3 employees + 1 supervisor) and 4 weeks
 * of herd, tasks, milk, money, problems, medical notes, and audit history.
 *
 * Idempotent. Re-running replaces rows whose ids start with demo_.
 * Past overdue tasks already in the database are marked verified so the
 * board shows finished work instead of a month of lateness.
 *
 *   node ./scripts/seed-demo.mjs --remote
 *   node ./scripts/seed-demo.mjs            # local D1
 *
 * Logins after seeding (PIN 123456 for every staff account):
 *   Admin:      admin@gowshala.local / Admin123!
 *   Supervisor: SUP001 or 9811100111 / 123456   (Suresh)
 *   Employee:   EMP001 or 9876543210 / 123456   (Ramesh)
 *   Employee:   EMP002 or 8829010215 / 123456   (Paras)
 *   Employee:   EMP003 or 9709870743 / 123456   (Santosh)
 */

import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const FARM = "farm_gowshala_01";
const ADMIN = "user_admin_01";
const PIN_HASH = "NVOZVGSiB7Ug6J6ijOs5Fw==:+iyyN2rhnEGaoooY6dVPKl1QUQYUyc7SyF6PzBFThHo=";
const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;
const RATE = 52;

const RAMESH = "user_employee_01";
const PARAS = "57536526-f4f1-4f3e-b643-55ea884c7ed5";
const SANTOSH = "36c93d74-98b4-412d-824c-e62a2677d5c3";
const SURESH = "user_supervisor_01";

const remote = process.argv.includes("--remote");

function farmDateKey(date = new Date()) {
  const ist = new Date(date.getTime() + IST_OFFSET_MS);
  const y = ist.getUTCFullYear();
  const m = String(ist.getUTCMonth() + 1).padStart(2, "0");
  const d = String(ist.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDays(dateKey, days) {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d) + days * 86400000);
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
}

function weekday(dateKey) {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

function daysBetween(startKey, endKey) {
  const [ys, ms, ds] = startKey.split("-").map(Number);
  const [ye, me, de] = endKey.split("-").map(Number);
  return Math.round((Date.UTC(ye, me - 1, de) - Date.UTC(ys, ms - 1, ds)) / 86400000);
}

function at(dateKey, hm) {
  const [y, m, d] = dateKey.split("-").map(Number);
  const [hh, mm] = hm.split(":").map(Number);
  return new Date(Date.UTC(y, m - 1, d, hh, mm, 0) - IST_OFFSET_MS).toISOString();
}

function q(value) {
  if (value == null) return "NULL";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "NULL";
  return `'${String(value).replaceAll("'", "''")}'`;
}

const statements = [];
function stmt(sql) {
  statements.push(sql.trim());
}

function insertRows(table, columns, rows, orIgnore = false) {
  const size = 12;
  for (let i = 0; i < rows.length; i += size) {
    const chunk = rows.slice(i, i + size);
    const values = chunk
      .map((row) => `(${columns.map((column) => q(row[column])).join(", ")})`)
      .join(",\n");
    stmt(`INSERT${orIgnore ? " OR IGNORE" : ""} INTO ${table} (${columns.join(", ")}) VALUES\n${values}`);
  }
}

const today = farmDateKey();
const historyStart = addDays(today, -27);
const horizonEnd = addDays(today, 6);
const todayStartIso = at(today, "00:00");

stmt(`DELETE FROM task_worker_notes WHERE id LIKE 'demo_%' OR task_instance_id IN (
  SELECT id FROM task_instances WHERE id LIKE 'demo_%' OR template_id LIKE 'ttpl_demo_%'
)`);
stmt(`DELETE FROM task_proofs WHERE id LIKE 'demo_%' OR task_instance_id IN (
  SELECT id FROM task_instances WHERE id LIKE 'demo_%' OR template_id LIKE 'ttpl_demo_%'
)`);
stmt(`DELETE FROM task_assignments WHERE id LIKE 'demo_%' OR task_instance_id IN (
  SELECT id FROM task_instances WHERE id LIKE 'demo_%' OR template_id LIKE 'ttpl_demo_%'
)`);
stmt(`DELETE FROM task_instances WHERE id LIKE 'demo_%' OR template_id LIKE 'ttpl_demo_%'`);
stmt(`DELETE FROM milk_entries WHERE id LIKE 'demo_%' OR session_id LIKE 'demo_%'`);
stmt(`DELETE FROM milk_sessions WHERE id LIKE 'demo_%'`);
stmt(`DELETE FROM milk_ledger_entries WHERE id LIKE 'demo_%'`);
stmt(`DELETE FROM expenses WHERE id LIKE 'demo_%'`);
stmt(`DELETE FROM employee_requests WHERE id LIKE 'demo_%'`);
stmt(`DELETE FROM problems WHERE id LIKE 'demo_%'`);
stmt(`DELETE FROM cow_medical_records WHERE id LIKE 'demo_%'`);
stmt(`DELETE FROM audit_logs WHERE id LIKE 'demo_%'`);
stmt(`DELETE FROM expense_presets WHERE id LIKE 'demo_%'`);
stmt(`DELETE FROM cow_group_members WHERE cow_id LIKE 'cow_demo_%'`);
stmt(`DELETE FROM cow_tag_history WHERE id LIKE 'demo_tag_%' OR id = 'tag_gauri_old'`);
stmt(`DELETE FROM cows WHERE id LIKE 'cow_demo_%'`);

stmt(`UPDATE task_instances
  SET status = 'VERIFIED', started_at = due_start_at, completed_at = due_end_at, updated_at = due_end_at
  WHERE status = 'OVERDUE' AND due_start_at < ${q(todayStartIso)}`);

stmt(`UPDATE farms SET milk_rate_per_litre = ${RATE}, name = 'Gowshala' WHERE id = ${q(FARM)}`);

stmt(`UPDATE users SET is_active = 0, pin_hash = ${q(PIN_HASH)}, display_name = 'Ramesh', phone = '9876543210' WHERE id = ${q(RAMESH)}`);
stmt(`UPDATE employee_profiles SET employee_code = 'EMP001', team = 'Milking', employment_status = 'INACTIVE', joining_date = '2024-04-01' WHERE user_id = ${q(RAMESH)}`);

stmt(`UPDATE users SET is_active = 1, pin_hash = ${q(PIN_HASH)}, display_name = 'Paras', phone = '8829010215' WHERE id = ${q(PARAS)}`);
stmt(`UPDATE employee_profiles SET employee_code = 'EMP002', team = 'Feeding', employment_status = 'ACTIVE', joining_date = '2024-08-12' WHERE user_id = ${q(PARAS)}`);

stmt(`UPDATE users SET is_active = 0, pin_hash = ${q(PIN_HASH)}, display_name = 'Santosh', phone = '9709870743' WHERE id = ${q(SANTOSH)}`);
stmt(`UPDATE employee_profiles SET employee_code = 'EMP003', team = 'Shed', employment_status = 'INACTIVE', joining_date = '2025-01-06' WHERE user_id = ${q(SANTOSH)}`);

stmt(`INSERT INTO users (id, phone, display_name, pin_hash, is_active)
  VALUES (${q(SURESH)}, '9811100111', 'Suresh', ${q(PIN_HASH)}, 0)
  ON CONFLICT(id) DO UPDATE SET
    phone = excluded.phone,
    display_name = excluded.display_name,
    pin_hash = excluded.pin_hash,
    is_active = 0`);
stmt(`INSERT INTO employee_profiles (id, user_id, farm_id, employee_code, team, joining_date, employment_status)
  VALUES ('emp_suresh', ${q(SURESH)}, ${q(FARM)}, 'SUP001', 'Supervision', '2023-11-01', 'INACTIVE')
  ON CONFLICT(id) DO UPDATE SET
    employee_code = 'SUP001',
    team = 'Supervision',
    employment_status = 'INACTIVE'`);
stmt(`INSERT OR IGNORE INTO user_roles (user_id, role_id) VALUES (${q(SURESH)}, 'role_supervisor')`);
stmt(`DELETE FROM user_roles WHERE user_id = ${q(SURESH)} AND role_id != 'role_supervisor'`);

stmt(`UPDATE fodder_items SET quantity = 840, unit = 'kg', days_left = 12 WHERE id = 'f88e7843-cfe8-4a48-af55-e45ed872b98f'`);
stmt(`UPDATE fodder_items SET quantity = 260, unit = 'kg', days_left = 4 WHERE id = '8293e0cf-97fd-4e43-ae21-6ebfe1f357b9'`);
stmt(`UPDATE fodder_items SET quantity = 180, unit = 'kg', days_left = 9 WHERE id = '3483455f-5731-440b-b62e-9cd4a8590551'`);

stmt(`INSERT OR IGNORE INTO task_categories (id, farm_id, code, name, sort_order) VALUES
  ('tcat_shed', ${q(FARM)}, 'SHED', 'Shed Cleaning', 3),
  ('tcat_watering', ${q(FARM)}, 'WATERING', 'Watering', 6),
  ('tcat_field', ${q(FARM)}, 'FIELD', 'Crop / Field Work', 7),
  ('tcat_vet', ${q(FARM)}, 'VET', 'Veterinary', 8),
  ('tcat_fodder', ${q(FARM)}, 'FODDER', 'Fodder / Grass', 9),
  ('tcat_cowcare', ${q(FARM)}, 'COW_CARE', 'Cow Care', 10)`);

stmt(`INSERT OR IGNORE INTO farm_locations (id, farm_id, name, code, sort_order) VALUES
  ('loc_all_sheds', ${q(FARM)}, 'All sheds', 'ALL', 10),
  ('loc_shed_c', ${q(FARM)}, 'Shed C', 'SHED-C', 11),
  ('loc_milk_room', ${q(FARM)}, 'Milk room', 'MILK-R', 12),
  ('loc_feed_store', ${q(FARM)}, 'Feed store', 'FEED-S', 13)`);

stmt(`INSERT OR IGNORE INTO cow_groups (id, farm_id, name, code, description) VALUES
  ('grp_bulls', ${q(FARM)}, 'Bulls', 'BULL', 'Breeding bulls')`);

const cows = [
  ["cow_gauri", "COW-0001", "438721", "Gauri", "Gir", "FEMALE", 6, "2020-03-02", "LACTATING", 3, "2026-06-12", "OPEN", "loc_main_shed", "Steady milker. Prefers the left stall."],
  ["cow_radha", "COW-0002", "438729", "Radha", "Gir", "FEMALE", 5, "2021-01-18", "LACTATING", 2, "2026-05-02", "PREGNANT", "loc_main_shed", "In calf. Due around February."],
  ["cow_lakshmi", "COW-0003", "438731", "Lakshmi", "Sahiwal", "FEMALE", 7, "2019-08-09", "LACTATING", 4, "2026-04-20", "OPEN", "loc_main_shed", "Highest yielder in the shed."],
  ["cow_demo_shyama", "COW-0004", "438740", "Shyama", "Gir", "FEMALE", 4, "2022-02-14", "LACTATING", 2, "2026-07-01", "OPEN", "loc_main_shed", "Calm. Easy to milk."],
  ["cow_demo_padma", "COW-0005", "438748", "Padma", "Sahiwal", "FEMALE", 5, "2021-06-21", "LACTATING", 2, "2026-06-28", "PREGNANT", "loc_main_shed", "Second lactation, holding well."],
  ["cow_demo_ganga", "COW-0006", "438755", "Ganga", "Gir", "FEMALE", 8, "2018-11-03", "DRY", 5, "2026-09-15", "OPEN", "loc_main_shed", "Dried off before the next calving."],
  ["cow_demo_saraswati", "COW-0007", "438760", "Saraswati", "Tharparkar", "FEMALE", 6, "2020-05-19", "DRY", 3, "2026-08-30", "PREGNANT", "loc_main_shed", "Resting. Pregnancy confirmed."],
  ["cow_demo_bala", "COW-0008", "438770", "Bala", "Gir", "FEMALE", 0, "2026-08-20", "CALF", null, null, "OPEN", "loc_calf_shed", "Gauri's calf. On milk."],
  ["cow_demo_munna", "COW-0009", "438771", "Munna", "Sahiwal", "MALE", 0, "2026-09-02", "CALF", null, null, "OPEN", "loc_calf_shed", "Lakshmi's calf."],
  ["cow_demo_nandi", "COW-0010", "438780", "Nandi", "Gir", "MALE", 4, "2022-04-11", null, null, null, "OPEN", "loc_main_shed", "Herd bull. Keep separate at feeding."],
];

for (const [id, code, tag, name, breed, gender, age, dob, lactation, lactationNo, calved, pregnancy, location, notes] of cows) {
  stmt(`INSERT INTO cows (
      id, farm_id, internal_code, current_tag_number, name, breed, gender,
      date_of_birth, approximate_age_years, status, location_id,
      lactation_status, lactation_number, last_calving_date, pregnancy_status, notes
    ) VALUES (
      ${q(id)}, ${q(FARM)}, ${q(code)}, ${q(tag)}, ${q(name)}, ${q(breed)}, ${q(gender)},
      ${q(dob)}, ${q(age)}, 'ACTIVE', ${q(location)},
      ${q(lactation)}, ${q(lactationNo)}, ${q(calved)}, ${q(pregnancy)}, ${q(notes)}
    )
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      breed = excluded.breed,
      gender = excluded.gender,
      date_of_birth = excluded.date_of_birth,
      approximate_age_years = excluded.approximate_age_years,
      status = 'ACTIVE',
      location_id = excluded.location_id,
      lactation_status = excluded.lactation_status,
      lactation_number = excluded.lactation_number,
      last_calving_date = excluded.last_calving_date,
      pregnancy_status = excluded.pregnancy_status,
      notes = excluded.notes,
      current_tag_number = excluded.current_tag_number`);
}

stmt(`INSERT OR IGNORE INTO cow_tag_history (id, cow_id, tag_number, active_from, active_to, is_current, notes) VALUES
  ('tag_gauri_old', 'cow_gauri', '438700', '2024-01-15', '2025-11-01', 0, 'Worn tag, replaced.')`);

insertRows(
  "cow_tag_history",
  ["id", "cow_id", "tag_number", "active_from", "is_current"],
  cows.map(([id, , tag]) => ({
    id: id.startsWith("cow_demo_") ? `demo_tag_${id.slice("cow_demo_".length)}` : `tag_${id.slice(4)}_1`,
    cow_id: id,
    tag_number: tag,
    active_from: "2025-11-01",
    is_current: 1,
  })),
  true,
);

const members = [
  ["grp_lactating", "cow_gauri"],
  ["grp_lactating", "cow_radha"],
  ["grp_lactating", "cow_lakshmi"],
  ["grp_lactating", "cow_demo_shyama"],
  ["grp_lactating", "cow_demo_padma"],
  ["grp_pregnant", "cow_radha"],
  ["grp_pregnant", "cow_demo_padma"],
  ["grp_pregnant", "cow_demo_saraswati"],
  ["grp_dry", "cow_demo_ganga"],
  ["grp_dry", "cow_demo_saraswati"],
  ["grp_calves", "cow_demo_bala"],
  ["grp_calves", "cow_demo_munna"],
  ["grp_bulls", "cow_demo_nandi"],
];
stmt(
  `INSERT OR IGNORE INTO cow_group_members (group_id, cow_id) VALUES\n${members
    .map(([group, cow]) => `(${q(group)}, ${q(cow)})`)
    .join(",\n")}`,
);

const routines = [
  {
    id: "milk_am",
    categoryId: "tcat_milking",
    categoryName: "Milking",
    name: "Morning milking",
    instructions: "Milk every lactating cow and note anything unusual.",
    assignee: RAMESH,
    proof: "VIDEO",
    schedule: "DAILY",
    start: "05:30",
    end: "07:00",
    location: "loc_milking",
    startDate: historyStart,
  },
  {
    id: "milk_pm",
    categoryId: "tcat_milking",
    categoryName: "Milking",
    name: "Evening milking",
    instructions: "Second milking. Wipe udders and check the cans.",
    assignee: RAMESH,
    proof: "NONE",
    schedule: "DAILY",
    start: "16:00",
    end: "17:30",
    location: "loc_milking",
    startDate: historyStart,
  },
  {
    id: "feed",
    categoryId: "tcat_feeding",
    categoryName: "Feeding",
    name: "Morning feed",
    instructions: "Lay dry fodder, then green, then the concentrate.",
    assignee: PARAS,
    proof: "NONE",
    schedule: "DAILY",
    start: "07:30",
    end: "09:00",
    location: "loc_main_shed",
    startDate: historyStart,
  },
  {
    id: "water",
    categoryId: "tcat_watering",
    categoryName: "Watering",
    name: "Fill the troughs",
    instructions: "Check every trough in the main shed and the calf shed.",
    assignee: PARAS,
    proof: "NONE",
    schedule: "DAILY",
    start: "15:00",
    end: "16:00",
    location: "loc_water",
    startDate: historyStart,
  },
  {
    id: "gobar",
    categoryId: "tcat_gobar",
    categoryName: "Gobar / Waste",
    name: "Clear the gobar",
    instructions: "Lift gobar from the main shed into the pit.",
    assignee: SANTOSH,
    proof: "NONE",
    schedule: "DAILY",
    start: "09:00",
    end: "10:30",
    location: "loc_gobar",
    startDate: historyStart,
  },
  {
    id: "round",
    categoryId: "tcat_general",
    categoryName: "General Farm Work",
    name: "Supervisor round",
    instructions: "Walk the sheds, note sick cows, and check the water.",
    assignee: SURESH,
    proof: "NONE",
    schedule: "WEEKDAYS",
    weekdays: [1, 2, 3, 4, 5, 6],
    start: "08:30",
    end: "10:00",
    location: "loc_main_shed",
    startDate: historyStart,
  },
  {
    id: "field",
    categoryId: "tcat_field",
    categoryName: "Crop / Field Work",
    name: "Cut napier grass",
    instructions: "Cut field A and stack it by the feed store.",
    assignee: PARAS,
    proof: "NONE",
    schedule: "EVERY_N_DAYS",
    interval: 7,
    start: "10:00",
    end: "12:00",
    location: "loc_napier_a",
    startDate: historyStart,
  },
  {
    id: "vet",
    categoryId: "tcat_vet",
    categoryName: "Veterinary",
    name: "Vet visit  herd check",
    instructions: "Walk the vet through lactating and dry cows.",
    assignee: SURESH,
    proof: "NONE",
    schedule: "ONE_TIME",
    start: "11:00",
    end: "13:00",
    location: "loc_main_shed",
    startDate: addDays(today, -10),
  },
  {
    id: "deworm",
    categoryId: "tcat_vet",
    categoryName: "Veterinary",
    name: "Deworm the calves",
    instructions: "Dose Bala and Munna and note it on their cards.",
    assignee: SURESH,
    proof: "NONE",
    schedule: "ONE_TIME",
    start: "09:30",
    end: "10:30",
    location: "loc_calf_shed",
    startDate: addDays(today, 3),
  },
  {
    id: "dung",
    categoryId: "tcat_gobar",
    categoryName: "Gobar / Waste",
    name: "Collect dung (gobar)",
    instructions: "Collect dung from every shed and take it to the pit.",
    assignee: PARAS,
    proof: "VIDEO",
    schedule: "DAILY",
    start: "09:00",
    end: "09:30",
    location: "loc_all_sheds",
    scopeType: "LOCATION",
    startDate: historyStart,
  },
  {
    id: "clean_shed",
    categoryId: "tcat_shed",
    categoryName: "Shed Cleaning",
    name: "Clean the shed",
    instructions: "Sweep the floors and clear leftover dung after collection.",
    assignee: PARAS,
    proof: "VIDEO",
    schedule: "DAILY",
    start: "09:30",
    end: "10:00",
    location: "loc_all_sheds",
    scopeType: "LOCATION",
    startDate: historyStart,
  },
  {
    id: "cow_health",
    categoryId: "tcat_cowcare",
    categoryName: "Cow Care",
    name: "Check cow health",
    instructions: "Look over the cows in Shed C. Note any that are off feed or limping.",
    assignee: PARAS,
    proof: "VIDEO",
    schedule: "DAILY",
    start: "10:30",
    end: "11:00",
    location: "loc_shed_c",
    scopeType: "LOCATION",
    startDate: historyStart,
  },
  {
    id: "fodder_stock",
    categoryId: "tcat_fodder",
    categoryName: "Fodder / Grass",
    name: "Fodder stock check",
    instructions: "Check dry fodder, green fodder, and concentrate. Note what is running low.",
    assignee: PARAS,
    proof: "VIDEO",
    schedule: "DAILY",
    start: "13:00",
    end: "13:30",
    location: "loc_feed_store",
    scopeType: "LOCATION",
    startDate: historyStart,
  },
  {
    id: "milk_collect",
    categoryId: "tcat_milking",
    categoryName: "Milking",
    name: "Evening milk collection",
    instructions: "Collect the evening milk in the milk room and check the cans.",
    assignee: PARAS,
    proof: "VIDEO",
    schedule: "DAILY",
    start: "17:00",
    end: "17:45",
    location: "loc_milk_room",
    scopeType: "LOCATION",
    startDate: historyStart,
  },
  {
    id: "feed_pm",
    categoryId: "tcat_feeding",
    categoryName: "Feeding",
    name: "Evening feeding",
    instructions: "Feed every shed. Dry fodder first, then green.",
    assignee: PARAS,
    proof: "VIDEO",
    schedule: "DAILY",
    start: "18:00",
    end: "18:45",
    location: "loc_all_sheds",
    scopeType: "LOCATION",
    startDate: historyStart,
  },
];

for (const routine of routines) {
  const templateId = `ttpl_demo_${routine.id}`;
  const versionId = `ttver_demo_${routine.id}`;
  const ruleId = `tsched_demo_${routine.id}`;
  stmt(`INSERT INTO task_templates (
      id, farm_id, category_id, name, description, instructions, is_active, horizon_weeks, current_version_id
    ) VALUES (
      ${q(templateId)}, ${q(FARM)}, ${q(routine.categoryId)}, ${q(routine.name)}, ${q(routine.name)},
      ${q(routine.instructions)}, 1, 1, ${q(versionId)}
    )
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      instructions = excluded.instructions,
      is_active = 1,
      current_version_id = excluded.current_version_id`);
  const scopeType = routine.scopeType ?? "GENERAL";
  const scopeId = scopeType === "LOCATION" ? routine.location : null;
  stmt(`INSERT INTO task_template_versions (
      id, template_id, version_number, name, category_id, category_name, instructions,
      scope_type, scope_id, assignee_type, assignee_id, proof_type, proof_min_seconds, proof_max_seconds
    ) VALUES (
      ${q(versionId)}, ${q(templateId)}, 1, ${q(routine.name)}, ${q(routine.categoryId)}, ${q(routine.categoryName)},
      ${q(routine.instructions)}, ${q(scopeType)}, ${q(scopeId)}, 'USER', ${q(routine.assignee)}, ${q(routine.proof)}, 5, 10
    )
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      instructions = excluded.instructions,
      assignee_id = excluded.assignee_id,
      proof_type = excluded.proof_type,
      scope_type = excluded.scope_type,
      scope_id = excluded.scope_id`);
  stmt(`INSERT INTO task_schedule_rules (
      id, template_id, schedule_type, window_start, window_end, interval_days, weekdays_json,
      start_date, grace_minutes, is_active
    ) VALUES (
      ${q(ruleId)}, ${q(templateId)}, ${q(routine.schedule)}, ${q(routine.start)}, ${q(routine.end)},
      ${q(routine.interval ?? null)}, ${q(routine.weekdays ? JSON.stringify(routine.weekdays) : null)},
      ${q(routine.startDate)}, 15, 1
    )
    ON CONFLICT(id) DO UPDATE SET
      window_start = excluded.window_start,
      window_end = excluded.window_end,
      start_date = excluded.start_date,
      is_active = 1`);
}

const instances = [];
const assignments = [];
const proofs = [];
const notes = [];
let taskSeq = 0;

for (const routine of routines) {
  for (let cursor = historyStart; daysBetween(cursor, horizonEnd) >= 0; cursor = addDays(cursor, 1)) {
    if (cursor < routine.startDate) continue;
    if (routine.schedule === "ONE_TIME" && cursor !== routine.startDate) continue;
    if (routine.schedule === "WEEKDAYS" && !routine.weekdays.includes(weekday(cursor))) continue;
    if (routine.schedule === "EVERY_N_DAYS" && daysBetween(routine.startDate, cursor) % routine.interval !== 0) continue;

    const dueStart = at(cursor, routine.start);
    const dueEnd = at(cursor, routine.end);
    const grace = new Date(new Date(dueEnd).getTime() + 15 * 60 * 1000).toISOString();
    let status = "ASSIGNED";
    if (cursor < today) {
      if (taskSeq % 17 === 0) status = "CANCELLED";
      else if (taskSeq % 13 === 0) status = "SKIPPED";
      else if (taskSeq % 11 === 0) status = "REJECTED";
      else status = taskSeq % 3 === 0 ? "COMPLETED" : "VERIFIED";
    } else if (cursor === today) {
      const now = Date.now();
      const startMs = new Date(dueStart).getTime();
      const endMs = new Date(dueEnd).getTime();
      if (now > endMs + 15 * 60 * 1000) status = "OVERDUE";
      else if (now >= startMs && now <= endMs + 15 * 60 * 1000) status = "IN_PROGRESS";
      else status = "ASSIGNED";
    }

    const id = `demo_task_${routine.id}_${cursor}`;
    const done = status === "COMPLETED" || status === "VERIFIED" || status === "REJECTED";
    const scopePart = routine.scopeType === "LOCATION" ? routine.location : "GENERAL";
    const people = routine.assignees?.length ? routine.assignees : [routine.assignee];
    instances.push({
      id,
      farm_id: FARM,
      template_id: `ttpl_demo_${routine.id}`,
      template_version_id: `ttver_demo_${routine.id}`,
      schedule_rule_id: `tsched_demo_${routine.id}`,
      occurrence_key: `ttver_demo_${routine.id}:tsched_demo_${routine.id}:${dueStart}:${scopePart}`,
      name: routine.name,
      instructions: routine.instructions,
      category_name: routine.categoryName,
      proof_type: routine.proof,
      proof_min_seconds: 5,
      proof_max_seconds: 10,
      quantity_required: 0,
      status,
      due_start_at: dueStart,
      due_end_at: dueEnd,
      grace_until_at: grace,
      location_id: routine.location,
      scope_type: "GENERAL",
      started_at: status === "ASSIGNED" || status === "CANCELLED" || status === "SKIPPED" ? null : dueStart,
      completed_at: done ? dueEnd : null,
    });
    people.forEach((userId, personIndex) => {
      assignments.push({
        id: personIndex === 0 ? `demo_asg_${routine.id}_${cursor}` : `demo_asg_${routine.id}_${cursor}_${personIndex}`,
        task_instance_id: id,
        user_id: userId,
        assigned_at: dueStart,
      });
    });
    if (routine.proof === "VIDEO" && (status === "VERIFIED" || status === "COMPLETED")) {
      proofs.push({
        id: `demo_proof_${routine.id}_${cursor}`,
        farm_id: FARM,
        task_instance_id: id,
        user_id: routine.assignee,
        status: "CONFIRMED",
        server_started_at: dueStart,
        server_received_at: dueEnd,
        duration_seconds: 8,
        mime_type: "video/webm",
        phase: "PRIMARY",
      });
    }
    if (done && taskSeq % 5 === 0) {
      notes.push({
        id: `demo_note_${routine.id}_${cursor}`,
        task_instance_id: id,
        user_id: routine.assignee,
        body: "Done. Nothing unusual in the shed.",
        created_at: dueEnd,
      });
    }
    taskSeq += 1;
  }
}

insertRows("task_instances", [
  "id", "farm_id", "template_id", "template_version_id", "schedule_rule_id", "occurrence_key",
  "name", "instructions", "category_name", "proof_type", "proof_min_seconds", "proof_max_seconds",
  "quantity_required", "status", "due_start_at", "due_end_at", "grace_until_at",
  "location_id", "scope_type", "started_at", "completed_at",
], instances);
insertRows("task_assignments", ["id", "task_instance_id", "user_id", "assigned_at"], assignments);
insertRows("task_proofs", [
  "id", "farm_id", "task_instance_id", "user_id", "status", "server_started_at", "server_received_at",
  "duration_seconds", "mime_type", "phase",
], proofs);
insertRows("task_worker_notes", ["id", "task_instance_id", "user_id", "body", "created_at"], notes);

const milkers = [
  ["cow_gauri", 8.6],
  ["cow_radha", 7.4],
  ["cow_lakshmi", 9.2],
  ["cow_demo_shyama", 6.8],
  ["cow_demo_padma", 7.9],
];
const sessions = [];
const entries = [];
const dayTotals = [];

for (let offset = 0; offset <= 27; offset += 1) {
  const dateKey = addDays(historyStart, offset);
  let dayLitres = 0;
  for (const shift of ["MORNING", "EVENING"]) {
    const open = dateKey === today && shift === "EVENING";
    const sessionId = `demo_ms_${dateKey}_${shift}`;
    const started = at(dateKey, shift === "MORNING" ? "05:40" : "16:10");
    sessions.push({
      id: sessionId,
      farm_id: FARM,
      farm_date: dateKey,
      shift,
      status: open ? "OPEN" : "COMPLETED",
      started_at: started,
      completed_at: open ? null : at(dateKey, shift === "MORNING" ? "07:10" : "17:40"),
      created_by: RAMESH,
      notes: open ? null : "Recorded in the shed.",
    });
    if (open) continue;
    milkers.forEach(([cowId, base], index) => {
      const wobble = ((offset * 3 + index + (shift === "EVENING" ? 2 : 0)) % 5) * 0.2;
      const litres = Math.round((base + wobble) * (shift === "EVENING" ? 0.86 : 1) * 10) / 10;
      dayLitres += litres;
      entries.push({
        id: `demo_me_${dateKey}_${shift}_${cowId.replace(/^cow_/, "")}`,
        session_id: sessionId,
        farm_id: FARM,
        cow_id: cowId,
        litres,
        entered_by: RAMESH,
        recorded_at: started,
        notes: offset === 3 && cowId === "cow_gauri" && shift === "MORNING" ? "Corrected after a second weighing." : null,
      });
    });
  }
  dayTotals.push({ dateKey, litres: Math.round(dayLitres * 10) / 10 });
}

insertRows("milk_sessions", [
  "id", "farm_id", "farm_date", "shift", "status", "started_at", "completed_at", "created_by", "notes",
], sessions);
insertRows("milk_entries", [
  "id", "session_id", "farm_id", "cow_id", "litres", "entered_by", "recorded_at", "notes",
], entries);

stmt(`INSERT OR IGNORE INTO milk_buyers (id, farm_id, name) VALUES
  ('demo_buyer_dairy', ${q(FARM)}, 'Shree Dairy'),
  ('demo_buyer_hotel', ${q(FARM)}, 'Hotel Rajputana')`);

const ledger = [];
for (const day of dayTotals) {
  const offset = daysBetween(historyStart, day.dateKey);
  if (offset % 2 === 0 && day.litres > 0) {
    const buyer = offset % 4 === 0 ? "demo_buyer_hotel" : "demo_buyer_dairy";
    const litres = Math.round(day.litres * 0.7 * 10) / 10;
    ledger.push({
      id: `demo_led_sale_${day.dateKey}`,
      farm_id: FARM,
      buyer_id: buyer,
      kind: "SALE",
      litres,
      rate: RATE,
      amount: Math.round(litres * RATE),
      note: "Morning and evening cans.",
      recorded_by: ADMIN,
      recorded_at: at(day.dateKey, "18:30"),
    });
  }
  if (offset % 7 === 6) {
    ledger.push({
      id: `demo_led_pay_${day.dateKey}`,
      farm_id: FARM,
      buyer_id: "demo_buyer_dairy",
      kind: "PAYMENT",
      litres: 0,
      rate: 0,
      amount: 18000,
      note: "Weekly payment received.",
      recorded_by: ADMIN,
      recorded_at: at(day.dateKey, "19:00"),
    });
  }
}
insertRows("milk_ledger_entries", [
  "id", "farm_id", "buyer_id", "kind", "litres", "rate", "amount", "note", "recorded_by", "recorded_at",
], ledger);

stmt(`INSERT INTO expense_presets (id, farm_id, category_id, name, description, amount, is_active, sort_order) VALUES
  ('demo_preset_feed', ${q(FARM)}, 'ecat_feed', 'Cattle feed bag', 'One 50 kg bag of concentrate', 1850, 1, 1),
  ('demo_preset_diesel', ${q(FARM)}, 'ecat_diesel', 'Diesel can', '20 litres for the chaff cutter', 1900, 1, 2),
  ('demo_preset_deworm', ${q(FARM)}, 'ecat_veterinary', 'Deworming dose', 'Dose for one adult cow', 180, 1, 3),
  ('demo_preset_rope', ${q(FARM)}, 'ecat_equipment', 'Rope and bucket', 'Shed replacements', 640, 1, 4)`);

const expensePlan = [
  [-26, "ecat_feed", "demo_preset_feed", RAMESH, 1850, "APPROVED", "Cattle feed bag"],
  [-24, "ecat_diesel", "demo_preset_diesel", SANTOSH, 1900, "APPROVED", "Diesel can"],
  [-21, "ecat_veterinary", "demo_preset_deworm", SURESH, 900, "APPROVED", "Deworming for five cows"],
  [-18, "ecat_maintenance", null, SANTOSH, 2400, "APPROVED", "Weld the main gate"],
  [-16, "ecat_transport", null, PARAS, 700, "APPROVED", "Fodder tempo from the field"],
  [-14, "ecat_feed", "demo_preset_feed", RAMESH, 3700, "APPROVED", "Two bags of cattle feed"],
  [-12, "ecat_equipment", "demo_preset_rope", SANTOSH, 640, "REJECTED", "Rope and bucket"],
  [-9, "ecat_veterinary", null, SURESH, 1500, "APPROVED", "Vet visit fee"],
  [-7, "ecat_diesel", "demo_preset_diesel", SANTOSH, 1900, "APPROVED", "Diesel can"],
  [-5, "ecat_other", null, PARAS, 350, "APPROVED", "Lime for the shed floor"],
  [-3, "ecat_feed", "demo_preset_feed", RAMESH, 1850, "SUBMITTED", "Cattle feed bag"],
  [-1, "ecat_maintenance", null, SANTOSH, 800, "SUBMITTED", "Replace a broken tap"],
  [0, "ecat_transport", null, PARAS, 500, "SUBMITTED", "Carry green fodder"],
];
const coveredExpenseDays = new Set(expensePlan.map(([offset]) => addDays(today, offset)));
const expenseRotation = [
  ["ecat_feed", RAMESH, 1850, "Cattle feed bag"],
  ["ecat_diesel", SANTOSH, 950, "Diesel for the cutter"],
  ["ecat_veterinary", SURESH, 480, "Medicine and dressing"],
  ["ecat_maintenance", SANTOSH, 720, "Shed repair"],
  ["ecat_transport", PARAS, 650, "Fodder transport"],
  ["ecat_equipment", SANTOSH, 540, "Shed tools"],
  ["ecat_other", PARAS, 300, "Misc shed supplies"],
];
for (let offset = -27; offset <= 0; offset++) {
  const dateKey = addDays(today, offset);
  if (coveredExpenseDays.has(dateKey)) continue;
  const [category, who, amount, description] = expenseRotation[Math.abs(offset) % expenseRotation.length];
  expensePlan.push([offset, category, null, who, amount, "APPROVED", description]);
}
insertRows(
  "expenses",
  ["id", "farm_id", "category_id", "preset_id", "submitted_by", "amount", "expense_date", "description", "status", "decided_by", "decided_at", "decision_note"],
  expensePlan.map(([offset, category, preset, who, amount, status, description]) => {
    const dateKey = addDays(today, offset);
    const decided = status === "SUBMITTED" ? null : ADMIN;
    return {
      id: `demo_exp_${dateKey}_${category.slice(5)}`,
      farm_id: FARM,
      category_id: category,
      preset_id: preset,
      submitted_by: who,
      amount,
      expense_date: dateKey,
      description,
      status,
      decided_by: decided,
      decided_at: decided ? at(dateKey, "20:00") : null,
      decision_note: status === "REJECTED" ? "Already bought this week." : decided ? "Ok." : null,
    };
  }),
);

const requestPlan = [
  [-25, "rtype_purchase", RAMESH, "Feed for next week", "Two bags before the store runs out.", 3700, "HIGH", "APPROVED"],
  [-22, "rtype_medicine", SURESH, "Calcium gel", "Three lactating cows are down on yield.", 1200, "HIGH", "APPROVED"],
  [-19, "rtype_repair", SANTOSH, "Shed roof leak", "Water drips onto Lakshmi's stall when it rains.", null, "NORMAL", "APPROVED"],
  [-15, "rtype_leave", PARAS, "Leave for a wedding", "Away on Sunday and Monday.", null, "LOW", "APPROVED"],
  [-11, "rtype_equipment", SANTOSH, "New milking cans", "Two cans are dented and hard to clean.", 2800, "NORMAL", "REJECTED"],
  [-8, "rtype_transport", PARAS, "Tempo for napier", "Need a vehicle for field A.", 900, "NORMAL", "APPROVED"],
  [-4, "rtype_cash_advance", RAMESH, "Advance for the market", "Buying a halter and oil.", 1500, "NORMAL", "SUBMITTED"],
  [-2, "rtype_material", SANTOSH, "Bleaching powder", "For the water troughs.", 400, "LOW", "SUBMITTED"],
  [0, "rtype_other", PARAS, "Extra hand on Sunday", "Festival crowd, need one more person at the gate.", null, "NORMAL", "SUBMITTED"],
];
insertRows(
  "employee_requests",
  ["id", "farm_id", "type_id", "submitted_by", "title", "description", "amount", "priority", "status", "decided_by", "decided_at", "decision_note"],
  requestPlan.map(([offset, type, who, title, description, amount, priority, status], index) => {
    const dateKey = addDays(today, offset);
    const decided = status === "SUBMITTED" ? null : ADMIN;
    return {
      id: `demo_req_${index}`,
      farm_id: FARM,
      type_id: type,
      submitted_by: who,
      title,
      description,
      amount,
      priority,
      status,
      decided_by: decided,
      decided_at: decided ? at(dateKey, "21:00") : null,
      decision_note: status === "REJECTED" ? "Repair the old cans first." : decided ? "Approved." : null,
    };
  }),
);

const problemPlan = [
  [-20, "water", SANTOSH, "RESOLVED", "Main trough", "Trough by Gauri was empty at noon.", "cow_gauri"],
  [-16, "fodder", PARAS, "RESOLVED", "Feed store", "Green fodder finished a day early.", null],
  [-13, "health", SURESH, "RESOLVED", "Main Cow Shed", "Shyama was off feed in the morning.", "cow_demo_shyama"],
  [-9, "clean", SANTOSH, "RESOLVED", "Calf Shed", "Calf pen needed a wash-down.", "cow_demo_bala"],
  [-6, "equipment", SANTOSH, "OPEN", "Milking Area", "One can handle is loose.", null],
  [-4, "electricity", SURESH, "OPEN", "Ghee Room", "Tube light flickers.", null],
  [-2, "material", PARAS, "OPEN", "Feed Storage", "Need more gunny bags.", null],
  [0, "other", RAMESH, "OPEN", "Main Cow Shed", "A dog got in at dawn. Gate latch is weak.", null],
];
insertRows(
  "problems",
  ["id", "farm_id", "reporter_id", "type", "status", "location_text", "note", "cow_id", "created_at", "resolved_at", "resolved_by"],
  problemPlan.map(([offset, type, who, status, where, note, cow], index) => {
    const dateKey = addDays(today, offset);
    return {
      id: `demo_problem_${index}`,
      farm_id: FARM,
      reporter_id: who,
      type,
      status,
      location_text: where,
      note,
      cow_id: cow,
      created_at: at(dateKey, "11:15"),
      resolved_at: status === "RESOLVED" ? at(dateKey, "17:00") : null,
      resolved_by: status === "RESOLVED" ? SURESH : null,
    };
  }),
);

const medicalPlan = [
  [-24, "cow_gauri", "checkup", "RESOLVED", "Routine check. Temperature normal."],
  [-18, "cow_demo_shyama", "treatment", "RESOLVED", "Off feed. Given a stomach drench. Eating again."],
  [-14, "cow_lakshmi", "vaccination", "RESOLVED", "FMD booster."],
  [-12, "cow_radha", "report", "RESOLVED", "Pregnancy check. In calf."],
  [-8, "cow_demo_ganga", "issue", "OPEN", "Slight limp on the near hind. Watching it."],
  [-3, "cow_demo_bala", "emergency", "RESOLVED", "Scour in the morning. Settled by evening."],
  [-1, "cow_demo_padma", "checkup", "OPEN", "Due for a pregnancy recheck."],
  [0, "cow_nandi_skip", "checkup", "OPEN", ""],
];
insertRows(
  "cow_medical_records",
  ["id", "farm_id", "cow_id", "kind", "status", "note", "recorded_at", "recorded_by", "resolved_at", "resolved_by"],
  medicalPlan
    .filter((row) => row[1] !== "cow_nandi_skip")
    .map(([offset, cow, kind, status, note], index) => {
      const dateKey = addDays(today, offset);
      return {
        id: `demo_med_${index}`,
        farm_id: FARM,
        cow_id: cow,
        kind,
        status,
        note,
        recorded_at: at(dateKey, "12:00"),
        recorded_by: SURESH,
        resolved_at: status === "RESOLVED" ? at(dateKey, "18:00") : null,
        resolved_by: status === "RESOLVED" ? SURESH : null,
      };
    }),
);

const audits = [
  ["employee.updated", "employee", "emp_suresh", "Suresh set as supervisor."],
  ["cow.created", "cow", "cow_demo_shyama", "Shyama added to the herd."],
  ["cow.tag_changed", "cow", "cow_gauri", "Gauri retagged from 438700 to 438721."],
  ["task.completed", "task", "demo_task_milk_am_" + addDays(today, -1), "Morning milking completed."],
  ["task.verified", "task", "demo_task_feed_" + addDays(today, -1), "Morning feed verified."],
  ["milk.entry_created", "milk_entry", `demo_me_${addDays(today, -1)}_MORNING_gauri`, "Gauri morning litres entered."],
  ["milk.entry_corrected", "milk_entry", `demo_me_${addDays(historyStart, 3)}_MORNING_gauri`, "Gauri morning litres corrected."],
  ["expense.submitted", "expense", `demo_exp_${addDays(today, -1)}_maintenance`, "Tap repair submitted."],
  ["expense.approved", "expense", `demo_exp_${addDays(today, -5)}_other`, "Lime approved."],
  ["expense.rejected", "expense", `demo_exp_${addDays(today, -12)}_equipment`, "Rope and bucket rejected."],
  ["request.submitted", "request", "demo_req_6", "Cash advance submitted."],
  ["request.approved", "request", "demo_req_0", "Feed purchase approved."],
  ["request.rejected", "request", "demo_req_4", "New cans rejected."],
  ["problem.reported", "problem", "demo_problem_7", "Gate latch reported."],
  ["problem.resolved", "problem", "demo_problem_0", "Empty trough resolved."],
  ["medical.logged", "medical", "demo_med_6", "Padma checkup logged."],
  ["medical.resolved", "medical", "demo_med_1", "Shyama treatment resolved."],
];
insertRows(
  "audit_logs",
  ["id", "farm_id", "actor_id", "event", "entity_type", "entity_id", "metadata_json", "created_at"],
  audits.map(([event, entityType, entityId, message], index) => ({
    id: `demo_audit_${index}`,
    farm_id: FARM,
    actor_id: index % 2 === 0 ? ADMIN : SURESH,
    event,
    entity_type: entityType,
    entity_id: entityId,
    metadata_json: JSON.stringify({ message }),
    created_at: at(addDays(today, -Math.min(index, 27)), "18:10"),
  })),
);

function runChunks() {
  const dir = mkdtempSync(join(tmpdir(), "gowshala-seed-"));
  const size = 25;
  try {
    for (let i = 0; i < statements.length; i += size) {
      const file = join(dir, `chunk-${i}.sql`);
      writeFileSync(file, statements.slice(i, i + size).join(";\n") + ";\n", "utf8");
      const args = ["exec", "wrangler", "d1", "execute", "gowshala", "--file", file];
      if (remote) args.push("--remote");
      else args.push("--local");
      const result = spawnSync("pnpm", args, { stdio: "inherit", shell: true });
      if (result.status !== 0) {
        console.error(`Seed chunk starting at statement ${i} failed.`);
        process.exit(result.status ?? 1);
      }
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

console.log(
  `Seeding ${remote ? "remote" : "local"} D1: ${instances.length} tasks, ${entries.length} milk entries, ${statements.length} statements. Today is ${today}.`,
);
runChunks();
console.log("Demo seed finished.");
