import { z } from "zod";

import { loginWithEmailPassword, loginWithEmployeePin } from "@/server/auth/login";
import { isEmployeeUiDevBypass } from "@/lib/env/runtime";
import { isMobileUserAgent } from "@/lib/utils/mobile";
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
]);

export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return Response.json({ error: "Invalid credentials payload" }, { status: 400 });
  }

  if (
    parsed.data.mode === "employee" &&
    !isEmployeeUiDevBypass() &&
    !isMobileUserAgent(request.headers.get("user-agent"))
  ) {
    return Response.json(
      { error: "Employee login is only allowed from a mobile phone." },
      { status: 403 },
    );
  }

  try {
    const result =
      parsed.data.mode === "admin"
        ? await loginWithEmailPassword(parsed.data.email, parsed.data.password)
        : await loginWithEmployeePin(parsed.data.identifier, parsed.data.pin);

    const roles = await getUserRoles(result.userId);
    return Response.json({
      ok: true,
      displayName: result.displayName,
      roles,
    });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Login failed" },
      { status: 401 },
    );
  }
}
