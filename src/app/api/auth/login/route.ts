import { z } from "zod";

import { loginWithEmailPassword } from "@/server/auth/login";
import { verifyLoginOtp } from "@/server/auth/otp";
import { getTranslator } from "@/i18n/server";
import { getUserRoles } from "@/server/permissions/check";

const bodySchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("admin"),
    email: z.string().email(),
    password: z.string().min(8),
  }),
  z.object({
    mode: z.literal("otp"),
    identifier: z.string().min(3),
    otp: z.string().regex(/^\d{6}$/),
  }),
]);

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

  try {
    const result =
      parsed.data.mode === "admin"
        ? await loginWithEmailPassword(parsed.data.email, parsed.data.password)
        : await verifyLoginOtp(parsed.data.identifier, parsed.data.otp);

    const roles = await getUserRoles(result.userId);
    let redirectTo = "/employee/today";
    if (roles.includes("ADMIN") || roles.includes("SUPERVISOR")) redirectTo = "/admin";

    return Response.json({
      ok: true,
      displayName: result.displayName,
      roles,
      redirectTo,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "errors.auth.loginFailed";
    const translated = message.startsWith("errors.") ? t(message) : t("errors.auth.loginFailed");
    return Response.json({ error: translated }, { status: 401 });
  }
}
