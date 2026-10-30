import { asc, eq } from "drizzle-orm";

import { getDb } from "@/db/client";
import { employeeProfiles, roles, userRoles, users } from "@/db/schema";
import { DEFAULT_FARM_ID } from "@/lib/constants/farm";
import type { RoleCode } from "@/lib/constants/permissions";
import { isIndianMobile, normalizeIndianMobile } from "@/lib/formatting/phone";
import { hashSecret } from "@/server/auth/crypto";
import { writeAuditLog } from "@/server/audit/service";

const ROLE_ID: Record<RoleCode, string> = {
  ADMIN: "role_admin",
  SUPERVISOR: "role_supervisor",
  EMPLOYEE: "role_employee",
  GUEST: "role_guest",
};

export async function listEmployees(farmId = DEFAULT_FARM_ID) {
  const db = getDb();
  return db
    .select({
      profileId: employeeProfiles.id,
      userId: users.id,
      employeeCode: employeeProfiles.employeeCode,
      displayName: users.displayName,
      phone: users.phone,
      email: users.email,
      team: employeeProfiles.team,
      employmentStatus: employeeProfiles.employmentStatus,
      isActive: users.isActive,
      joiningDate: employeeProfiles.joiningDate,
    })
    .from(employeeProfiles)
    .innerJoin(users, eq(employeeProfiles.userId, users.id))
    .where(eq(employeeProfiles.farmId, farmId))
    .orderBy(asc(employeeProfiles.employeeCode))
    .all();
}

export async function createEmployee(input: {
  employeeCode: string;
  displayName: string;
  phone?: string;
  email?: string;
  team?: string;
  pin?: string;
  role?: Extract<RoleCode, "EMPLOYEE" | "SUPERVISOR">;
  farmId?: string;
  actorId?: string;
}) {
  const phone = input.phone ? normalizeIndianMobile(input.phone) : null;
  if (!phone || !isIndianMobile(phone)) {
    throw new Error("errors.employee.phoneRequired");
  }
  if (input.pin && !/^\d{4,6}$/.test(input.pin)) {
    throw new Error("errors.employee.pinDigits");
  }

  const db = getDb();
  const taken = await db.select().from(users).where(eq(users.phone, phone)).get();
  if (taken) throw new Error("errors.employee.phoneTaken");

  const userId = crypto.randomUUID();
  const profileId = crypto.randomUUID();
  const pinHash = input.pin ? await hashSecret(input.pin) : null;
  const role = input.role ?? "EMPLOYEE";
  const farmId = input.farmId ?? DEFAULT_FARM_ID;

  await db.insert(users).values({
    id: userId,
    displayName: input.displayName.trim(),
    phone,
    email: input.email?.trim().toLowerCase() || null,
    pinHash,
    isActive: true,
  });

  await db.insert(employeeProfiles).values({
    id: profileId,
    userId,
    farmId,
    employeeCode: input.employeeCode.trim().toUpperCase(),
    team: input.team?.trim() || null,
    employmentStatus: "ACTIVE",
  });

  await db.insert(userRoles).values({
    userId,
    roleId: ROLE_ID[role],
  });

  await writeAuditLog({
    farmId,
    actorId: input.actorId ?? null,
    event: "employee.created",
    entityType: "employee",
    entityId: profileId,
    after: {
      userId,
      employeeCode: input.employeeCode.trim().toUpperCase(),
      displayName: input.displayName.trim(),
      role,
    },
  });

  return { userId, profileId };
}

export async function updateEmployee(
  profileId: string,
  input: {
    displayName?: string;
    phone?: string;
    team?: string;
    employmentStatus?: "ACTIVE" | "INACTIVE";
    pin?: string;
  },
) {
  const db = getDb();
  const profile = await db
    .select()
    .from(employeeProfiles)
    .where(eq(employeeProfiles.id, profileId))
    .get();
  if (!profile) throw new Error("Employee not found");

  if (input.displayName !== undefined || input.phone !== undefined || input.pin) {
    await db
      .update(users)
      .set({
        ...(input.displayName !== undefined ? { displayName: input.displayName.trim() } : {}),
        ...(input.phone !== undefined
          ? {
              phone: (() => {
                if (!input.phone.trim()) return null;
                const normalized = normalizeIndianMobile(input.phone);
                if (!normalized || !isIndianMobile(normalized)) {
                  throw new Error("errors.employee.phoneRequired");
                }
                return normalized;
              })(),
            }
          : {}),
        ...(input.pin ? { pinHash: await hashSecret(input.pin) } : {}),
        ...(input.employmentStatus === "INACTIVE" ? { isActive: false } : {}),
        ...(input.employmentStatus === "ACTIVE" ? { isActive: true } : {}),
        updatedAt: new Date().toISOString(),
      })
      .where(eq(users.id, profile.userId));
  }

  await db
    .update(employeeProfiles)
    .set({
      ...(input.team !== undefined ? { team: input.team.trim() || null } : {}),
      ...(input.employmentStatus !== undefined ? { employmentStatus: input.employmentStatus } : {}),
      updatedAt: new Date().toISOString(),
    })
    .where(eq(employeeProfiles.id, profileId));
}

export async function deactivateEmployee(profileId: string, actorId?: string) {
  const db = getDb();
  const profile = await db
    .select()
    .from(employeeProfiles)
    .where(eq(employeeProfiles.id, profileId))
    .get();
  await updateEmployee(profileId, { employmentStatus: "INACTIVE" });
  if (profile) {
    await writeAuditLog({
      farmId: profile.farmId,
      actorId: actorId ?? null,
      event: "employee.deactivated",
      entityType: "employee",
      entityId: profileId,
      before: { employmentStatus: profile.employmentStatus },
      after: { employmentStatus: "INACTIVE" },
    });
  }
}

export async function listAssignableRoles() {
  const db = getDb();
  return db
    .select({ id: roles.id, code: roles.code, name: roles.name })
    .from(roles)
    .all();
}
