import { eq } from "drizzle-orm";

import { getDb } from "@/db/client";
import { employeeProfiles, users } from "@/db/schema";
import { isIndianMobile, normalizeIndianMobile } from "@/lib/formatting/phone";
import { verifySecret } from "@/server/auth/crypto";
import {
  assertNotRateLimited,
  clearRateLimit,
  recordFailedLogin,
} from "@/server/auth/rate-limit";
import { createSession } from "@/server/auth/session";

export async function loginWithEmailPassword(
  email: string,
  password: string,
  options?: { setCookie?: boolean },
) {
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
  const session = await createSession(user.id, options);
  return {
    userId: user.id,
    displayName: user.displayName,
    token: session.token,
    sessionId: session.sessionId,
  };
}

export async function loginWithEmployeePin(
  identifier: string,
  pin: string,
  options?: { setCookie?: boolean },
) {
  const normalized = identifier.trim();
  const phone = normalizeIndianMobile(normalized);
  const key = `employee:${(phone ?? normalized).toLowerCase()}`;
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
    : null;

  if (!user && phone && isIndianMobile(phone)) {
    user = await db.select().from(users).where(eq(users.phone, phone)).get();
  }

  if (!user) {
    user = await db.select().from(users).where(eq(users.email, normalized.toLowerCase())).get();
  }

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
  const session = await createSession(user.id, options);
  return {
    userId: user.id,
    displayName: user.displayName,
    token: session.token,
    sessionId: session.sessionId,
  };
}
