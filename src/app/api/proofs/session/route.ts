import { z } from "zod";

import { createProofSession } from "@/server/proof/service";
import { requirePermission } from "@/server/permissions/check";
import { getTranslator } from "@/i18n/server";

const bodySchema = z.object({
  taskId: z.string().min(1),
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
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return Response.json({ error: t("errors.proof.taskRequired") }, { status: 400 });
  }

  try {
    const session = await createProofSession(
      parsed.data.taskId,
      user.id,
      request.headers.get("user-agent"),
      parsed.data.phase ?? "PRIMARY",
    );
    return Response.json({
      ok: true,
      proofId: session.proofId,
      status: session.status,
      minSeconds: session.minSeconds,
      maxSeconds: session.maxSeconds,
      alreadyConfirmed: session.alreadyConfirmed,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "errors.proof.failedSession";
    const key = message.startsWith("errors.") ? message : "errors.proof.failedSession";
    return Response.json({ error: t(key) }, { status: 400 });
  }
}
