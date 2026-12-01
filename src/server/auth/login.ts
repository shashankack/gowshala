import { and, asc, eq } from "drizzle-orm";

import { getDb } from "@/db/client";
import { employeeProfiles, users } from "@/db/schema";
import { DEFAULT_FARM_ID } from "@/lib/constants/farm";
import { employeeLoginRequired } from "@/lib/env/employee-login";
import { isIndianMobile, normalizeIndianMobile } from "@/lib/formatting/phone";
import { verifySecret } from "@/server/auth/crypto";
import {
  assertNotRateLimited,
  clearRateLimit,
  recordFailedLogin,
} from "@/server/auth/rate-limit";
import { createSession } from "@/server/auth/session";
import { getUserRoles } from "@/server/permissions/check";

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

export type EmployeeCard = {
  userId: string;
  displayName: string;
  employeeCode: string;
  team: string | null;
  role: "EMPLOYEE" | "SUPERVISOR";
};

/** Active staff who may open a panel without a PIN. Admins are never included. */
export async function listEmployeeCards(farmId = DEFAULT_FARM_ID): Promise<EmployeeCard[]> {
  if (employeeLoginRequired()) throw new Error("Forbidden");

  const db = getDb();
  const rows = await db
    .select({
      userId: users.id,
      displayName: users.displayName,
      employeeCode: employeeProfiles.employeeCode,
      team: employeeProfiles.team,
    })
    .from(employeeProfiles)
    .innerJoin(users, eq(employeeProfiles.userId, users.id))
    .where(
      and(
        eq(employeeProfiles.farmId, farmId),
        eq(employeeProfiles.employmentStatus, "ACTIVE"),
        eq(users.isActive, true),
      ),
    )
    .orderBy(asc(users.displayName))
    .all();

  const cards: EmployeeCard[] = [];
  for (const row of rows) {
    const roles = await getUserRoles(row.userId);
    if (roles.includes("ADMIN")) continue;
    if (!roles.includes("EMPLOYEE") && !roles.includes("SUPERVISOR")) continue;
    cards.push({
      userId: row.userId,
      displayName: row.displayName,
      employeeCode: row.employeeCode,
      team: row.team,
      role: roles.includes("SUPERVISOR") ? "SUPERVISOR" : "EMPLOYEE",
    });
  }
  return cards;
}

/** Open a staff panel with no PIN. Refused while employee login is required. */
export async function loginWithEmployeeCard(
  userId: string,
  options?: { setCookie?: boolean },
) {
  if (employeeLoginRequired()) throw new Error("Forbidden");

  const db = getDb();
  const user = await db.select().from(users).where(eq(users.id, userId)).get();
  const profile = user
    ? await db
        .select()
        .from(employeeProfiles)
        .where(eq(employeeProfiles.userId, user.id))
        .get()
    : null;
  const roles = user ? await getUserRoles(user.id) : [];
  const allowed =
    !!user?.isActive &&
    profile?.employmentStatus === "ACTIVE" &&
    !roles.includes("ADMIN") &&
    (roles.includes("EMPLOYEE") || roles.includes("SUPERVISOR"));

  if (!allowed || !user) throw new Error("Forbidden");

  const session = await createSession(user.id, options);
  return {
    userId: user.id,
    displayName: user.displayName,
    token: session.token,
    sessionId: session.sessionId,
  };
}
