import { eq } from "drizzle-orm";

import { getDb } from "@/db/client";
import { authRateLimits } from "@/db/schema";
import {
  RATE_LIMIT_LOCK_MS,
  RATE_LIMIT_MAX_ATTEMPTS,
  RATE_LIMIT_WINDOW_MS,
} from "@/lib/constants/auth";

function nowIso() {
  return new Date().toISOString();
}

export async function assertNotRateLimited(key: string) {
  const db = getDb();
  const row = await db.select().from(authRateLimits).where(eq(authRateLimits.key, key)).get();

  if (!row) return;

  if (row.lockedUntil && new Date(row.lockedUntil).getTime() > Date.now()) {
    throw new Error("Too many login attempts. Try again later.");
  }
}

export async function recordFailedLogin(key: string) {
  const db = getDb();
  const existing = await db.select().from(authRateLimits).where(eq(authRateLimits.key, key)).get();
  const now = Date.now();

  if (!existing) {
    await db.insert(authRateLimits).values({
      key,
      attemptCount: 1,
      windowStartedAt: nowIso(),
      lockedUntil: null,
    });
    return;
  }

  const windowStart = new Date(existing.windowStartedAt).getTime();
  const inWindow = now - windowStart < RATE_LIMIT_WINDOW_MS;
  const attemptCount = inWindow ? existing.attemptCount + 1 : 1;
  const lockedUntil =
    attemptCount >= RATE_LIMIT_MAX_ATTEMPTS
      ? new Date(now + RATE_LIMIT_LOCK_MS).toISOString()
      : null;

  await db
    .update(authRateLimits)
    .set({
      attemptCount,
      windowStartedAt: inWindow ? existing.windowStartedAt : nowIso(),
      lockedUntil,
    })
    .where(eq(authRateLimits.key, key));
}

export async function clearRateLimit(key: string) {
  const db = getDb();
  await db.delete(authRateLimits).where(eq(authRateLimits.key, key));
}
