import { z } from "zod";

import { getTranslator } from "@/i18n/server";
import { requestLoginOtp } from "@/server/auth/otp";

const bodySchema = z.object({
  identifier: z.string().min(3).max(32),
});

export async function POST(request: Request) {
  const t = await getTranslator();
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return Response.json({ error: t("errors.auth.loginFailed") }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return Response.json({ error: t("worker.login.wrongPhone") }, { status: 400 });
  }

  try {
    const result = await requestLoginOtp(parsed.data.identifier);
    return Response.json({
      ok: true,
      phoneMasked: result.phoneMasked,
      expiresIn: result.expiresIn,
      ...(result.otp ? { otp: result.otp } : {}),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "errors.auth.smsFailed";
    const key = message.startsWith("errors.") ? message : "errors.auth.smsFailed";
    const status = key === "errors.auth.otpResendWait" || key === "errors.auth.tooManyLoginAttempts" ? 429 : 400;
    return Response.json({ error: t(key) }, { status });
  }
}
