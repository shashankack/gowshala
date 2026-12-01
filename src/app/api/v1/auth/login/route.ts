import { z } from "zod";

import { jsonError, jsonOk, readJson } from "@/server/api/http";
import {
  loginWithEmailPassword,
  loginWithEmployeeCard,
  loginWithEmployeePin,
} from "@/server/auth/login";
import { getUserRoles } from "@/server/permissions/check";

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

export async function POST(request: Request) {
  try {
    const json = await readJson(request);
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
      return jsonError(new Error("errors.auth.loginFailed"));
    }

    // Do not set Worker cookie  Vercel BFF holds the token.
    const opts = { setCookie: false as const };
    const result =
      parsed.data.mode === "admin"
        ? await loginWithEmailPassword(parsed.data.email, parsed.data.password, opts)
        : parsed.data.mode === "employee-card"
          ? await loginWithEmployeeCard(parsed.data.userId, opts)
          : await loginWithEmployeePin(parsed.data.identifier, parsed.data.pin, opts);

    const roles = await getUserRoles(result.userId);
    let redirectTo = "/employee/today";
    if (roles.includes("ADMIN") || roles.includes("SUPERVISOR")) redirectTo = "/admin";

    return jsonOk({
      ok: true,
      token: result.token,
      sessionId: result.sessionId,
      userId: result.userId,
      displayName: result.displayName,
      roles,
      redirectTo,
    });
  } catch (error) {
    return jsonError(error, "errors.auth.loginFailed");
  }
}
