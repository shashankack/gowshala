import { eq, or } from "drizzle-orm";

import { getDb } from "@/db/client";
import { employeeProfiles, users } from "@/db/schema";
import { verifySecret } from "@/server/auth/crypto";
import {
  assertNotRateLimited,
  clearRateLimit,
  recordFailedLogin,
} from "@/server/auth/rate-limit";
import { createSession } from "@/server/auth/session";

export async function loginWithEmailPassword(email: string, password: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const key = `email:${normalizedEmail}`;
  await assertNotRateLimited(key);

  const db = getDb();
  const user = await db.select().from(users).where(eq(users.email, normalizedEmail)).get();

  if (!user?.passwordHash || !user.isActive) {
    await recordFailedLogin(key);
    throw new Error("errors.auth.invalidEmailOrPassword");
  }

  const ok = await verifySecret(password, user.passwordHash);
  if (!ok) {
    await recordFailedLogin(key);
    throw new Error("errors.auth.invalidEmailOrPassword");
  }

  await clearRateLimit(key);
  await createSession(user.id);
  return { userId: user.id, displayName: user.displayName };
}

export async function loginWithEmployeePin(identifier: string, pin: string) {
  const normalized = identifier.trim();
  const key = `employee:${normalized.toLowerCase()}`;
  await assertNotRateLimited(key);

  if (!/^\d{4,6}$/.test(pin)) {
    await recordFailedLogin(key);
    throw new Error("errors.auth.invalidEmployeeCodeOrPin");
  }

  const db = getDb();
  const profile = await db
    .select()
    .from(employeeProfiles)
    .where(eq(employeeProfiles.employeeCode, normalized.toUpperCase()))
    .get();

  let user = profile
    ? await db.select().from(users).where(eq(users.id, profile.userId)).get()
    : await db
        .select()
        .from(users)
        .where(or(eq(users.phone, normalized), eq(users.email, normalized.toLowerCase())))
        .get();

  if (!user?.pinHash || !user.isActive) {
    await recordFailedLogin(key);
    throw new Error("errors.auth.invalidEmployeeCodeOrPin");
  }

  if (profile && profile.employmentStatus !== "ACTIVE") {
    await recordFailedLogin(key);
    throw new Error("errors.auth.invalidEmployeeCodeOrPin");
  }

  const ok = await verifySecret(pin, user.pinHash);
  if (!ok) {
    await recordFailedLogin(key);
    throw new Error("errors.auth.invalidEmployeeCodeOrPin");
  }

  await clearRateLimit(key);
  await createSession(user.id);
  return { userId: user.id, displayName: user.displayName };
}
