import { cache } from "react";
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

const ME_TTL_MS = 20_000;
const meCache = new Map<string, { at: number; value: MeResponse }>();

export function forgetCachedMe(token: string) {
  meCache.delete(token);
}

/** Session lookup, shared for the request and reused briefly across navigations. */
export const getMe = cache(async (): Promise<MeResponse | null> => {
  const token = await getWebSessionToken();
  if (!token) return null;

  const hit = meCache.get(token);
  if (hit && Date.now() - hit.at < ME_TTL_MS) return hit.value;

  try {
    const me = await apiGet<MeResponse>("/api/v1/auth/me");
    if (meCache.size > 100) meCache.clear();
    meCache.set(token, { at: Date.now(), value: me });
    return me;
  } catch {
    meCache.delete(token);
    return null;
  }
});

/**
 * Run a data fetch at the same time as a session check.
 * The session is enforced before a data error is surfaced.
 */
export async function afterGate<T>(gate: Promise<unknown>, load: Promise<T>): Promise<T> {
  const settled = load.then(
    (value) => ({ ok: true as const, value }),
    (error: unknown) => ({ ok: false as const, error }),
  );
  await gate;
  const result = await settled;
  if (!result.ok) throw result.error;
  return result.value;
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
