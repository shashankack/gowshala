export const AUDIT_EVENTS = [
  "employee.created",
  "employee.updated",
  "employee.deactivated",
  "cow.created",
  "cow.tag_changed",
  "task.completed",
  "task.verified",
  "milk.entry_created",
  "milk.entry_corrected",
  "milk.session_reopened",
  "expense.submitted",
  "expense.approved",
  "expense.rejected",
  "request.submitted",
  "request.approved",
  "request.rejected",
  "problem.reported",
  "problem.resolved",
  "medical.logged",
  "medical.resolved",
] as const;

export type AuditEvent = (typeof AUDIT_EVENTS)[number];

export const AUDIT_ENTITY_TYPES = [
  "employee",
  "cow",
  "task",
  "milk_entry",
  "milk_session",
  "expense",
  "request",
  "problem",
  "medical",
] as const;

export type AuditEntityType = (typeof AUDIT_ENTITY_TYPES)[number];
