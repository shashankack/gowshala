import { and, asc, eq, inArray } from "drizzle-orm";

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
  const rows = await db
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

  const roleRows = await db
    .select({ userId: userRoles.userId, code: roles.code })
    .from(userRoles)
    .innerJoin(roles, eq(userRoles.roleId, roles.id))
    .all();

  const codesByUser = new Map<string, string[]>();
  for (const row of roleRows) {
    const codes = codesByUser.get(row.userId) ?? [];
    codes.push(row.code);
    codesByUser.set(row.userId, codes);
  }

  return rows.map((row) => {
    const codes = codesByUser.get(row.userId) ?? [];
    const role = codes.includes("ADMIN")
      ? "ADMIN"
      : codes.includes("SUPERVISOR")
        ? "SUPERVISOR"
        : codes.includes("EMPLOYEE")
          ? "EMPLOYEE"
          : null;
    return { ...row, role };
  });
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
    employeeCode?: string;
    displayName?: string;
    phone?: string;
    team?: string;
    employmentStatus?: "ACTIVE" | "INACTIVE";
    pin?: string;
    role?: Extract<RoleCode, "EMPLOYEE" | "SUPERVISOR">;
    actorId?: string;
  },
) {
  const db = getDb();
  const profile = await db
    .select()
    .from(employeeProfiles)
    .where(eq(employeeProfiles.id, profileId))
    .get();
  if (!profile) throw new Error("errors.employee.notFound");

  const user = await db.select().from(users).where(eq(users.id, profile.userId)).get();
  if (!user) throw new Error("errors.employee.notFound");

  let phone: string | undefined;
  if (input.phone !== undefined) {
    const normalized = normalizeIndianMobile(input.phone);
    if (!normalized || !isIndianMobile(normalized)) throw new Error("errors.employee.phoneRequired");
    if (normalized !== user.phone) {
      const taken = await db.select().from(users).where(eq(users.phone, normalized)).get();
      if (taken && taken.id !== user.id) throw new Error("errors.employee.phoneTaken");
    }
    phone = normalized;
  }

  let employeeCode: string | undefined;
  if (input.employeeCode !== undefined) {
    const code = input.employeeCode.trim().toUpperCase();
    if (!code) throw new Error("errors.employee.codeNamePinRequired");
    if (code !== profile.employeeCode) {
      const taken = await db
        .select()
        .from(employeeProfiles)
        .where(eq(employeeProfiles.employeeCode, code))
        .get();
      if (taken && taken.id !== profile.id) throw new Error("errors.employee.codeTaken");
    }
    employeeCode = code;
  }

  if (input.pin && !/^\d{4,6}$/.test(input.pin)) throw new Error("errors.employee.pinDigits");

  const displayName = input.displayName?.trim();
  if (input.displayName !== undefined && !displayName) {
    throw new Error("errors.employee.codeNamePinRequired");
  }

  const now = new Date().toISOString();
  await db
    .update(users)
    .set({
      ...(displayName ? { displayName } : {}),
      ...(phone ? { phone } : {}),
      ...(input.pin ? { pinHash: await hashSecret(input.pin) } : {}),
      ...(input.employmentStatus === "INACTIVE" ? { isActive: false } : {}),
      ...(input.employmentStatus === "ACTIVE" ? { isActive: true } : {}),
      updatedAt: now,
    })
    .where(eq(users.id, profile.userId));

  await db
    .update(employeeProfiles)
    .set({
      ...(employeeCode ? { employeeCode } : {}),
      ...(input.team !== undefined ? { team: input.team.trim() || null } : {}),
      ...(input.employmentStatus !== undefined ? { employmentStatus: input.employmentStatus } : {}),
      updatedAt: now,
    })
    .where(eq(employeeProfiles.id, profileId));

  if (input.role) {
    const current = await db
      .select({ code: roles.code })
      .from(userRoles)
      .innerJoin(roles, eq(userRoles.roleId, roles.id))
      .where(eq(userRoles.userId, profile.userId))
      .all();
    if (!current.some((row) => row.code === "ADMIN")) {
      await db
        .delete(userRoles)
        .where(
          and(
            eq(userRoles.userId, profile.userId),
            inArray(userRoles.roleId, [ROLE_ID.EMPLOYEE, ROLE_ID.SUPERVISOR]),
          ),
        );
      await db.insert(userRoles).values({
        userId: profile.userId,
        roleId: ROLE_ID[input.role],
      });
    }
  }

  if (input.actorId) {
    await writeAuditLog({
      farmId: profile.farmId,
      actorId: input.actorId,
      event: "employee.updated",
      entityType: "employee",
      entityId: profileId,
      before: {
        employeeCode: profile.employeeCode,
        displayName: user.displayName,
        phone: user.phone,
        team: profile.team,
        employmentStatus: profile.employmentStatus,
      },
      after: {
        employeeCode: employeeCode ?? profile.employeeCode,
        displayName: displayName ?? user.displayName,
        phone: phone ?? user.phone,
        team: input.team !== undefined ? input.team.trim() || null : profile.team,
        employmentStatus: input.employmentStatus ?? profile.employmentStatus,
        role: input.role ?? null,
      },
    });
  }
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
