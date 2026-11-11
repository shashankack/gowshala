import { z } from "zod";

import { corsPreflight, jsonError, withCors } from "@/server/api/http";
import { requirePermission } from "@/server/permissions/check";
import { resetProofForRetake } from "@/server/proof/service";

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
    const parsed = bodySchema.safeParse(await request.json());
    if (!parsed.success) return withCors(request, jsonError(new Error("Invalid payload")));
    const result = await resetProofForRetake(
      parsed.data.taskId,
      user.id,
      parsed.data.phase ?? "PRIMARY",
    );
    return withCors(request, Response.json({ ok: true, ...result }));
  } catch (error) {
    return withCors(request, jsonError(error));
  }
}
