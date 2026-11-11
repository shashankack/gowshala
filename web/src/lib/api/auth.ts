import { redirect } from "next/navigation";

import { apiGet } from "@/lib/api/client";
import { getWebSessionToken } from "@/lib/api/session";

export type MeResponse = {
  user: {
    id: string;
    displayName: string;
    email: string | null;
    phone: string | null;
    isActive: boolean;
  };
  roles: string[];
  permissions: string[];
};

export async function getMe(): Promise<MeResponse | null> {
  const token = await getWebSessionToken();
  if (!token) return null;
  try {
    return await apiGet<MeResponse>("/api/v1/auth/me");
  } catch {
    return null;
  }
}

export async function requireMe() {
  const me = await getMe();
  if (!me) redirect("/login");
  return me;
}

export async function requireOwnerMe() {
  const me = await requireMe();
  if (!me.roles.includes("ADMIN") && !me.roles.includes("SUPERVISOR")) {
    redirect("/employee/today");
  }
  return me;
}

export function hasPermission(me: MeResponse, permission: string) {
  return me.permissions.includes(permission);
}

/** Require a session that holds `permission`; otherwise send the user to /login. */
export async function requirePermissionMe(permission: string) {
  const me = await requireMe();
  if (!hasPermission(me, permission)) redirect("/login");
  return me;
}
