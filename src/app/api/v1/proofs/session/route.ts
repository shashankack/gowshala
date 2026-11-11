import { z } from "zod";

import { corsPreflight, jsonError, withCors } from "@/server/api/http";
import { requirePermission } from "@/server/permissions/check";
import { createProofSession } from "@/server/proof/service";

const bodySchema = z.object({
  taskId: z.string().min(1),
  phase: z.enum(["PRIMARY", "BEFORE", "AFTER"]).optional(),
});

export function OPTIONS(request: Request) {
  return corsPreflight(request);
}

export async function POST(request: Request) {
  try {
    const user = await requirePermission("proof.create");
    const json = await request.json();
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) return withCors(request, jsonError(new Error("errors.proof.taskRequired")));

    const session = await createProofSession(
      parsed.data.taskId,
      user.id,
      request.headers.get("user-agent"),
      parsed.data.phase ?? "PRIMARY",
    );
    return withCors(
      request,
      Response.json({
        ok: true,
        proofId: session.proofId,
        status: session.status,
        minSeconds: session.minSeconds,
        maxSeconds: session.maxSeconds,
        alreadyConfirmed: session.alreadyConfirmed,
      }),
    );
  } catch (error) {
    return withCors(request, jsonError(error));
  }
}
