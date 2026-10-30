import { z } from "zod";

import { resetProofForRetake } from "@/server/proof/service";
import { requirePermission } from "@/server/permissions/check";
import { getTranslator } from "@/i18n/server";

const bodySchema = z.object({
  taskId: z.string().uuid(),
  phase: z.enum(["PRIMARY", "BEFORE", "AFTER"]).optional(),
});

export async function POST(request: Request) {
  const t = await getTranslator();
  let user;
  try {
    user = await requirePermission("proof.create");
  } catch {
    return Response.json({ error: t("errors.auth.loginFailed") }, { status: 401 });
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return Response.json({ error: t("errors.proof.invalidUpload") }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return Response.json({ error: t("errors.proof.invalidUpload") }, { status: 400 });
  }

  try {
    const result = await resetProofForRetake(parsed.data.taskId, user.id, parsed.data.phase);
    return Response.json({ ok: true, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "errors.proof.failedUpload";
    const key = message.startsWith("errors.") ? message : "errors.proof.failedUpload";
    return Response.json({ error: t(key) }, { status: 400 });
  }
}
