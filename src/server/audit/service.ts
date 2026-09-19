import { and, desc, eq, gte, lte } from "drizzle-orm";

import { getDb } from "@/db/client";
import { auditLogs, users } from "@/db/schema";
import { DEFAULT_FARM_ID } from "@/lib/constants/farm";
import type { AuditEntityType, AuditEvent } from "@/lib/constants/audit";

export type AuditWriteInput = {
  farmId?: string;
  actorId?: string | null;
  event: AuditEvent;
  entityType: AuditEntityType;
  entityId: string;
  before?: unknown;
  after?: unknown;
  metadata?: Record<string, unknown>;
};

function toJson(value: unknown): string | null {
  if (value == null) return null;
  try {
    return JSON.stringify(value);
  } catch {
    return null;
  }
}

/** Append-only audit write. Never update or delete rows. */
export async function writeAuditLog(input: AuditWriteInput) {
  const db = getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  await db.insert(auditLogs).values({
    id,
    farmId: input.farmId ?? DEFAULT_FARM_ID,
    actorId: input.actorId ?? null,
    event: input.event,
    entityType: input.entityType,
    entityId: input.entityId,
    beforeJson: toJson(input.before),
    afterJson: toJson(input.after),
    metadataJson: toJson(input.metadata),
    createdAt: now,
  });
  return id;
}

export async function listAuditLogs(input?: {
  farmId?: string;
  limit?: number;
  event?: string;
  fromIso?: string;
  toIso?: string;
}) {
  const farmId = input?.farmId ?? DEFAULT_FARM_ID;
  const limit = Math.min(Math.max(input?.limit ?? 100, 1), 500);
  const db = getDb();

  const conditions = [eq(auditLogs.farmId, farmId)];
  if (input?.event) conditions.push(eq(auditLogs.event, input.event));
  if (input?.fromIso) conditions.push(gte(auditLogs.createdAt, input.fromIso));
  if (input?.toIso) conditions.push(lte(auditLogs.createdAt, input.toIso));

  return db
    .select({
      id: auditLogs.id,
      event: auditLogs.event,
      entityType: auditLogs.entityType,
      entityId: auditLogs.entityId,
      beforeJson: auditLogs.beforeJson,
      afterJson: auditLogs.afterJson,
      metadataJson: auditLogs.metadataJson,
      createdAt: auditLogs.createdAt,
      actorId: auditLogs.actorId,
      actorName: users.displayName,
    })
    .from(auditLogs)
    .leftJoin(users, eq(auditLogs.actorId, users.id))
    .where(and(...conditions))
    .orderBy(desc(auditLogs.createdAt))
    .limit(limit)
    .all();
}
