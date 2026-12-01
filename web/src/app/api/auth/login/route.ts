import { z } from "zod";

import { getTranslator } from "@/i18n/server";
import { getApiBaseUrl } from "@/lib/api/config";
import { employeeLoginRequired } from "@/lib/auth/employee-login";
import { setWebSessionToken } from "@/lib/api/session";

export const dynamic = "force-dynamic";

const bodySchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("admin"),
    email: z.string().email(),
    password: z.string().min(8),
  }),
  z.object({
    mode: z.literal("employee"),
    identifier: z.string().min(1),
    pin: z.string().regex(/^\d{4,6}$/),
  }),
  z.object({
    mode: z.literal("employee-card"),
    userId: z.string().min(1),
  }),
]);

type LoginResult = {
  ok?: boolean;
  token?: string;
  roles?: string[];
  redirectTo?: string;
  displayName?: string;
  error?: string;
};

/**
 * Browser login: forwards credentials to the Worker, stores the returned
 * session token in an httpOnly cookie on this origin and never exposes it.
 * (Takes precedence over the catch-all /api proxy.)
 */
export async function POST(request: Request) {
  const t = await getTranslator();

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return Response.json({ error: t("errors.auth.loginFailed") }, { status: 400 });
  }

  if (parsed.data.mode === "employee-card" && employeeLoginRequired()) {
    return Response.json({ error: t("errors.auth.loginFailed") }, { status: 403 });
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${getApiBaseUrl()}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(parsed.data),
      cache: "no-store",
    });
  } catch {
    return Response.json({ error: t("errors.auth.loginFailed") }, { status: 502 });
  }

  const data = (await upstream.json().catch(() => ({}))) as LoginResult;
  if (!upstream.ok || !data.token) {
    const message = data.error ?? "errors.auth.loginFailed";
    return Response.json(
      { error: message.startsWith("errors.") ? t(message) : t("errors.auth.loginFailed") },
      { status: upstream.ok ? 401 : upstream.status },
    );
  }

  await setWebSessionToken(data.token);
  return Response.json({
    ok: true,
    displayName: data.displayName,
    roles: data.roles ?? [],
    redirectTo: data.redirectTo,
  });
}
