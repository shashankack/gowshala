import { and, asc, eq, inArray } from "drizzle-orm";

import { getDb } from "@/db/client";
import { taskAssignments, taskInstances, taskProofs, users } from "@/db/schema";
import { DEFAULT_FARM_ID } from "@/lib/constants/farm";
import { farmDateKey, farmLocalToUtc, listFarmDateKeys } from "@/lib/formatting/farm-time";
import { buildFarmObjectKey, getR2 } from "@/server/storage/r2";

const MAX_BYTES = 15 * 1024 * 1024; // total assembled video
const MAX_PART_BYTES = 512 * 1024; // 512KB chunks stays under tunnel/proxy limits

function normalizeMime(mime: string) {
  return mime.split(";")[0]!.trim().toLowerCase();
}

function assertVideoMime(mime: string) {
  const normalized = normalizeMime(mime || "video/webm");
  if (!normalized.startsWith("video/webm") && !normalized.startsWith("video/mp4")) {
    throw new Error("errors.proof.invalidMime");
  }
  return normalized;
}

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

function datePartsFromIso(iso: string) {
  const d = new Date(iso);
  return {
    year: String(d.getUTCFullYear()),
    month: pad2(d.getUTCMonth() + 1),
    day: pad2(d.getUTCDate()),
  };
}

function objectKeyForProof(proof: { id: string; farmId: string; taskInstanceId: string; serverStartedAt: string }, mime: string) {
  const { year, month, day } = datePartsFromIso(proof.serverStartedAt);
  const ext = mime.includes("mp4") ? "mp4" : "webm";
  return buildFarmObjectKey(
    proof.farmId,
    "proofs",
    year,
    month,
    day,
    proof.taskInstanceId,
    `${proof.id}.${ext}`,
  );
}

async function loadOwnedPendingProof(proofId: string, userId: string) {
  const db = getDb();
  const proof = await db.select().from(taskProofs).where(eq(taskProofs.id, proofId)).get();
  if (!proof) throw new Error("errors.proof.notFound");
  if (proof.userId !== userId) throw new Error("errors.proof.forbidden");
  if (proof.status === "CONFIRMED") return { proof, confirmed: true as const };
  if (proof.status !== "PENDING" && proof.status !== "UPLOADED") {
    throw new Error("errors.proof.invalidStatus");
  }
  return { proof, confirmed: false as const };
}

async function loadTaskForProof(taskInstanceId: string) {
  const db = getDb();
  const task = await db.select().from(taskInstances).where(eq(taskInstances.id, taskInstanceId)).get();
  if (!task) throw new Error("errors.proof.taskNotFound");
  return task;
}

function assertDuration(durationSeconds: number, min: number, max: number) {
  const duration = Math.round(durationSeconds);
  if (!Number.isFinite(duration) || duration <= 0) {
    throw new Error("errors.proof.invalidDuration");
  }
  if (duration < min || duration > max) {
    throw new Error("errors.proof.durationOutOfRange");
  }
  return duration;
}

async function assertAssigned(taskId: string, userId: string) {
  const db = getDb();
  const assignment = await db
    .select()
    .from(taskAssignments)
    .where(and(eq(taskAssignments.taskInstanceId, taskId), eq(taskAssignments.userId, userId)))
    .get();
  if (!assignment) throw new Error("errors.proof.notAssigned");
}

export type ProofPhase = "PRIMARY" | "BEFORE" | "AFTER";

export async function createProofSession(
  taskId: string,
  userId: string,
  userAgent?: string | null,
  phase: ProofPhase = "PRIMARY",
) {
  const db = getDb();
  await assertAssigned(taskId, userId);

  const task = await db.select().from(taskInstances).where(eq(taskInstances.id, taskId)).get();
  if (!task) throw new Error("errors.proof.taskNotFound");
  if (task.proofType !== "VIDEO") throw new Error("errors.proof.notRequired");
  if (!["IN_PROGRESS", "OVERDUE"].includes(task.status)) {
    throw new Error("errors.proof.taskNotStarted");
  }

  const confirmed = await db
    .select()
    .from(taskProofs)
    .where(
      and(
        eq(taskProofs.taskInstanceId, taskId),
        eq(taskProofs.userId, userId),
        eq(taskProofs.status, "CONFIRMED"),
        eq(taskProofs.phase, phase),
      ),
    )
    .get();
  if (confirmed) {
    return {
      proofId: confirmed.id,
      status: confirmed.status,
      minSeconds: task.proofMinSeconds,
      maxSeconds: task.proofMaxSeconds,
      alreadyConfirmed: true as const,
    };
  }

  const pending = await db
    .select()
    .from(taskProofs)
    .where(
      and(
        eq(taskProofs.taskInstanceId, taskId),
        eq(taskProofs.userId, userId),
        eq(taskProofs.status, "PENDING"),
        eq(taskProofs.phase, phase),
      ),
    )
    .get();

  if (pending) {
    return {
      proofId: pending.id,
      status: pending.status,
      minSeconds: task.proofMinSeconds,
      maxSeconds: task.proofMaxSeconds,
      alreadyConfirmed: false as const,
    };
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  await db.insert(taskProofs).values({
    id,
    farmId: task.farmId,
    taskInstanceId: taskId,
    userId,
    status: "PENDING",
    phase,
    serverStartedAt: now,
    userAgent: userAgent ?? null,
    createdAt: now,
    updatedAt: now,
  });

  return {
    proofId: id,
    status: "PENDING" as const,
    minSeconds: task.proofMinSeconds,
    maxSeconds: task.proofMaxSeconds,
    alreadyConfirmed: false as const,
  };
}

/** Staging key for tunnel-safe chunk uploads (R2 native multipart needs ≥5MiB parts). */
function stagingPartKey(finalKey: string, uploadId: string, partNumber: number) {
  return `${finalKey}.parts/${uploadId}/${partNumber}`;
}

export async function beginProofMultipartUpload(proofId: string, userId: string, mimeType: string) {
  const loaded = await loadOwnedPendingProof(proofId, userId);
  if (loaded.confirmed) {
    return { alreadyConfirmed: true as const, proofId };
  }
  const mime = assertVideoMime(mimeType);
  const key = objectKeyForProof(loaded.proof, mime);
  // Client-generated session id parts land as small R2 puts, assembled on complete.
  const uploadId = crypto.randomUUID();
  return {
    alreadyConfirmed: false as const,
    proofId,
    uploadId,
    key,
    mimeType: mime,
    maxPartBytes: MAX_PART_BYTES,
  };
}

export async function uploadProofMultipartPart(
  proofId: string,
  userId: string,
  input: {
    uploadId: string;
    key: string;
    partNumber: number;
    bytes: ArrayBuffer;
  },
) {
  const loaded = await loadOwnedPendingProof(proofId, userId);
  if (loaded.confirmed) {
    return { alreadyConfirmed: true as const };
  }
  const expectedKeyPrefix = `farm/${loaded.proof.farmId}/proofs/`;
  if (!input.key.startsWith(expectedKeyPrefix) || !input.key.includes(proofId)) {
    throw new Error("errors.proof.forbidden");
  }
  if (!input.uploadId || input.uploadId.length > 80) {
    throw new Error("errors.proof.invalidUpload");
  }
  if (!Number.isInteger(input.partNumber) || input.partNumber < 1 || input.partNumber > 1000) {
    throw new Error("errors.proof.invalidUpload");
  }
  if (input.bytes.byteLength <= 0 || input.bytes.byteLength > MAX_PART_BYTES) {
    throw new Error("errors.proof.invalidSize");
  }

  const partKey = stagingPartKey(input.key, input.uploadId, input.partNumber);
  const put = await getR2().put(partKey, input.bytes, {
    customMetadata: {
      proofId,
      uploadId: input.uploadId,
      partNumber: String(input.partNumber),
    },
  });
  return {
    alreadyConfirmed: false as const,
    partNumber: input.partNumber,
    etag: put.etag,
  };
}

export async function completeProofMultipartUpload(
  proofId: string,
  userId: string,
  input: {
    uploadId: string;
    key: string;
    mimeType: string;
    sizeBytes: number;
    parts: { partNumber: number; etag: string }[];
    durationSeconds: number;
    deviceCapturedAt?: string | null;
  },
) {
  const loaded = await loadOwnedPendingProof(proofId, userId);
  if (loaded.confirmed) {
    return loaded.proof;
  }

  const task = await loadTaskForProof(loaded.proof.taskInstanceId);
  const duration = assertDuration(
    input.durationSeconds,
    task.proofMinSeconds,
    task.proofMaxSeconds,
  );
  const mime = assertVideoMime(input.mimeType);
  if (input.sizeBytes <= 0 || input.sizeBytes > MAX_BYTES) {
    throw new Error("errors.proof.invalidSize");
  }
  const expectedKeyPrefix = `farm/${loaded.proof.farmId}/proofs/`;
  if (!input.key.startsWith(expectedKeyPrefix) || !input.key.includes(proofId)) {
    throw new Error("errors.proof.forbidden");
  }
  if (!input.uploadId || !input.parts.length) throw new Error("errors.proof.invalidUpload");

  const ordered = input.parts.slice().sort((a, b) => a.partNumber - b.partNumber);
  const chunks: ArrayBuffer[] = [];
  let assembled = 0;
  for (const part of ordered) {
    const partKey = stagingPartKey(input.key, input.uploadId, part.partNumber);
    const object = await getR2().get(partKey);
    if (!object) throw new Error("errors.proof.invalidUpload");
    const bytes = await object.arrayBuffer();
    assembled += bytes.byteLength;
    if (assembled > MAX_BYTES) throw new Error("errors.proof.invalidSize");
    chunks.push(bytes);
  }
  if (assembled !== input.sizeBytes) {
    throw new Error("errors.proof.invalidSize");
  }

  const merged = new Uint8Array(assembled);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(new Uint8Array(chunk), offset);
    offset += chunk.byteLength;
  }

  await getR2().put(input.key, merged, {
    httpMetadata: { contentType: mime },
    customMetadata: {
      proofId,
      taskInstanceId: loaded.proof.taskInstanceId,
      userId,
    },
  });

  await Promise.all(
    ordered.map((part) =>
      getR2().delete(stagingPartKey(input.key, input.uploadId, part.partNumber)),
    ),
  );

  const receivedAt = new Date().toISOString();
  const db = getDb();
  await db
    .update(taskProofs)
    .set({
      status: "CONFIRMED",
      serverReceivedAt: receivedAt,
      deviceCapturedAt: input.deviceCapturedAt ?? null,
      durationSeconds: duration,
      mimeType: mime,
      sizeBytes: input.sizeBytes,
      r2ObjectKey: input.key,
      updatedAt: receivedAt,
    })
    .where(eq(taskProofs.id, proofId));

  return db.select().from(taskProofs).where(eq(taskProofs.id, proofId)).get();
}

/** @deprecated Prefer multipart helpers kept for small local payloads */
export async function uploadAndConfirmProof(
  proofId: string,
  userId: string,
  file: {
    bytes: ArrayBuffer;
    mimeType: string;
    sizeBytes: number;
  },
  meta: {
    durationSeconds: number;
    deviceCapturedAt?: string | null;
  },
) {
  const loaded = await loadOwnedPendingProof(proofId, userId);
  if (loaded.confirmed) return loaded.proof;

  const task = await loadTaskForProof(loaded.proof.taskInstanceId);
  const duration = assertDuration(
    meta.durationSeconds,
    task.proofMinSeconds,
    task.proofMaxSeconds,
  );
  const mime = assertVideoMime(file.mimeType || "video/webm");
  if (file.sizeBytes <= 0 || file.sizeBytes > MAX_BYTES) {
    throw new Error("errors.proof.invalidSize");
  }

  const objectKey = objectKeyForProof(loaded.proof, mime);
  const receivedAt = new Date().toISOString();
  await getR2().put(objectKey, file.bytes, {
    httpMetadata: { contentType: mime },
    customMetadata: {
      proofId,
      taskInstanceId: loaded.proof.taskInstanceId,
      userId,
      durationSeconds: String(duration),
    },
  });

  const db = getDb();
  await db
    .update(taskProofs)
    .set({
      status: "CONFIRMED",
      serverReceivedAt: receivedAt,
      deviceCapturedAt: meta.deviceCapturedAt ?? null,
      durationSeconds: duration,
      mimeType: mime,
      sizeBytes: file.sizeBytes,
      r2ObjectKey: objectKey,
      updatedAt: receivedAt,
    })
    .where(eq(taskProofs.id, proofId));

  return db.select().from(taskProofs).where(eq(taskProofs.id, proofId)).get();
}

export async function listConfirmedProofsForTask(taskId: string, userId?: string) {
  const db = getDb();
  const conditions = [
    eq(taskProofs.taskInstanceId, taskId),
    eq(taskProofs.status, "CONFIRMED"),
  ];
  if (userId) conditions.push(eq(taskProofs.userId, userId));

  return db
    .select()
    .from(taskProofs)
    .where(and(...conditions))
    .orderBy(asc(taskProofs.createdAt))
    .all();
}

export async function getConfirmedProofForTask(taskId: string, userId?: string) {
  const db = getDb();
  const conditions = [
    eq(taskProofs.taskInstanceId, taskId),
    eq(taskProofs.status, "CONFIRMED"),
  ];
  if (userId) conditions.push(eq(taskProofs.userId, userId));

  return db
    .select()
    .from(taskProofs)
    .where(and(...conditions))
    .orderBy(asc(taskProofs.createdAt))
    .get();
}

/** Clear a confirmed proof so the employee can record again before completing. */
export async function resetProofForRetake(taskId: string, userId: string, phase?: ProofPhase) {
  await assertAssigned(taskId, userId);

  const task = await loadTaskForProof(taskId);
  if (["COMPLETED", "VERIFIED", "SUBMITTED"].includes(task.status)) {
    throw new Error("errors.proof.taskAlreadyDone");
  }
  if (!["IN_PROGRESS", "OVERDUE"].includes(task.status)) {
    throw new Error("errors.proof.taskNotStarted");
  }

  const proofs = await listConfirmedProofsForTask(taskId, userId);
  const proof = phase ? proofs.find((row) => row.phase === phase) : proofs[0];
  if (!proof) throw new Error("errors.proof.notFound");

  if (proof.r2ObjectKey) {
    try {
      await getR2().delete(proof.r2ObjectKey);
    } catch {
      /* best-effort cleanup */
    }
  }

  const now = new Date().toISOString();
  await getDb()
    .update(taskProofs)
    .set({
      status: "PENDING",
      r2ObjectKey: null,
      mimeType: null,
      sizeBytes: null,
      durationSeconds: null,
      serverReceivedAt: null,
      deviceCapturedAt: null,
      updatedAt: now,
    })
    .where(eq(taskProofs.id, proof.id));

  return { proofId: proof.id };
}

export async function listConfirmedProofsForFarmDate(
  dateKey = farmDateKey(),
  farmId = DEFAULT_FARM_ID,
) {
  const db = getDb();
  const start = farmLocalToUtc(dateKey, "00:00").toISOString();
  const endExclusive = farmLocalToUtc(listFarmDateKeys(dateKey, 1)[1]!, "00:00").toISOString();

  const rows = await db
    .select({
      proofId: taskProofs.id,
      taskInstanceId: taskProofs.taskInstanceId,
      userId: taskProofs.userId,
      displayName: users.displayName,
      durationSeconds: taskProofs.durationSeconds,
      mimeType: taskProofs.mimeType,
      status: taskProofs.status,
      serverReceivedAt: taskProofs.serverReceivedAt,
      taskName: taskInstances.name,
      taskStatus: taskInstances.status,
      dueStartAt: taskInstances.dueStartAt,
    })
    .from(taskProofs)
    .innerJoin(taskInstances, eq(taskProofs.taskInstanceId, taskInstances.id))
    .innerJoin(users, eq(taskProofs.userId, users.id))
    .where(
      and(
        eq(taskProofs.farmId, farmId),
        eq(taskProofs.status, "CONFIRMED"),
        eq(taskInstances.farmId, farmId),
      ),
    )
    .all();

  return rows.filter((r) => r.dueStartAt >= start && r.dueStartAt < endExclusive);
}

export async function getProofForAccess(proofId: string) {
  const db = getDb();
  return db.select().from(taskProofs).where(eq(taskProofs.id, proofId)).get();
}

export async function getProofHead(proofId: string) {
  const proof = await getProofForAccess(proofId);
  if (!proof?.r2ObjectKey) return null;
  const object = await getR2().head(proof.r2ObjectKey);
  if (!object) return null;
  return { proof, object };
}

export async function getProofObject(
  proofId: string,
  range?: { offset: number; length: number },
) {
  const proof = await getProofForAccess(proofId);
  if (!proof?.r2ObjectKey) return null;
  const object = range
    ? await getR2().get(proof.r2ObjectKey, { range })
    : await getR2().get(proof.r2ObjectKey);
  if (!object) return null;
  return { proof, object };
}

export async function listConfirmedProofIdsByTaskIds(taskIds: string[]) {
  if (taskIds.length === 0) return new Map<string, string>();
  const db = getDb();
  const rows = await db
    .select({
      taskInstanceId: taskProofs.taskInstanceId,
      proofId: taskProofs.id,
    })
    .from(taskProofs)
    .where(and(inArray(taskProofs.taskInstanceId, taskIds), eq(taskProofs.status, "CONFIRMED")))
    .all();

  const map = new Map<string, string>();
  for (const row of rows) {
    if (!map.has(row.taskInstanceId)) map.set(row.taskInstanceId, row.proofId);
  }
  return map;
}
