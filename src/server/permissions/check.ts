import { eq } from "drizzle-orm";

import { getDb } from "@/db/client";
import { permissions, rolePermissions, roles, userRoles } from "@/db/schema";
import type { PermissionCode, RoleCode } from "@/lib/constants/permissions";
import { getSessionUser, requireUser, type SessionUser } from "@/server/auth/session";

const ACCESS_CACHE_MS = 60_000;
const roleCache = new Map<string, { at: number; roles: RoleCode[] }>();
const permissionCache = new Map<string, { at: number; permissions: PermissionCode[] }>();

export async function getUserRoles(userId: string): Promise<RoleCode[]> {
  const hit = roleCache.get(userId);
  if (hit && Date.now() - hit.at < ACCESS_CACHE_MS) return hit.roles;

  const db = getDb();
  const rows = await db
    .select({ code: roles.code })
    .from(userRoles)
    .innerJoin(roles, eq(userRoles.roleId, roles.id))
    .where(eq(userRoles.userId, userId))
    .all();

  const roleList = rows.map((r) => r.code as RoleCode);
  if (roleCache.size > 200) roleCache.clear();
  roleCache.set(userId, { at: Date.now(), roles: roleList });
  return roleList;
}

export async function getUserPermissions(userId: string): Promise<PermissionCode[]> {
  const hit = permissionCache.get(userId);
  if (hit && Date.now() - hit.at < ACCESS_CACHE_MS) return hit.permissions;

  const db = getDb();
  const rows = await db
    .select({ code: permissions.code })
    .from(userRoles)
    .innerJoin(rolePermissions, eq(userRoles.roleId, rolePermissions.roleId))
    .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
    .where(eq(userRoles.userId, userId))
    .all();

  const permissionList = [...new Set(rows.map((r) => r.code as PermissionCode))];
  if (permissionCache.size > 200) permissionCache.clear();
  permissionCache.set(userId, { at: Date.now(), permissions: permissionList });
  return permissionList;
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
