import { eq } from "drizzle-orm";

import { getDb } from "@/db/client";
import { permissions, rolePermissions, roles, userRoles } from "@/db/schema";
import type { PermissionCode, RoleCode } from "@/lib/constants/permissions";
import { getSessionUser, requireUser, type SessionUser } from "@/server/auth/session";

export async function getUserRoles(userId: string): Promise<RoleCode[]> {
  const db = getDb();
  const rows = await db
    .select({ code: roles.code })
    .from(userRoles)
    .innerJoin(roles, eq(userRoles.roleId, roles.id))
    .where(eq(userRoles.userId, userId))
    .all();

  return rows.map((r) => r.code as RoleCode);
}

export async function getUserPermissions(userId: string): Promise<PermissionCode[]> {
  const db = getDb();
  const rows = await db
    .select({ code: permissions.code })
    .from(userRoles)
    .innerJoin(rolePermissions, eq(userRoles.roleId, rolePermissions.roleId))
    .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
    .where(eq(userRoles.userId, userId))
    .all();

  return [...new Set(rows.map((r) => r.code as PermissionCode))];
}

export async function userHasPermission(userId: string, permission: PermissionCode) {
  const perms = await getUserPermissions(userId);
  return perms.includes(permission);
}

export async function requirePermission(permission: PermissionCode): Promise<SessionUser> {
  const user = await requireUser();
  const allowed = await userHasPermission(user.id, permission);
  if (!allowed) {
    throw new Error("Forbidden");
  }
  return user;
}

export async function requireAnyPermission(
  required: readonly PermissionCode[],
): Promise<SessionUser> {
  const user = await requireUser();
  const perms = await getUserPermissions(user.id);
  if (!required.some((permission) => perms.includes(permission))) {
    throw new Error("Forbidden");
  }
  return user;
}

export async function requireOwner(): Promise<SessionUser> {
  const user = await requireUser();
  const rolesForUser = await getUserRoles(user.id);
  if (!rolesForUser.includes("ADMIN") && !rolesForUser.includes("SUPERVISOR")) {
    throw new Error("Forbidden");
  }
  return user;
}

export async function requireRole(role: RoleCode): Promise<SessionUser> {
  const user = await requireUser();
  const rolesForUser = await getUserRoles(user.id);
  if (!rolesForUser.includes(role)) {
    throw new Error("Forbidden");
  }
  return user;
}

export async function getAuthContext() {
  const user = await getSessionUser();
  if (!user) return null;
  const [roleList, permissionList] = await Promise.all([
    getUserRoles(user.id),
    getUserPermissions(user.id),
  ]);
  return { user, roles: roleList, permissions: permissionList };
}
