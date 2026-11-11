import { z } from "zod";

import { corsPreflight, jsonError, withCors } from "@/server/api/http";
import { requirePermission } from "@/server/permissions/check";
import { completeProofMultipartUpload } from "@/server/proof/service";

const bodySchema = z.object({
  uploadId: z.string().min(1),
  key: z.string().min(1),
  mimeType: z.string().min(1),
  sizeBytes: z.number().int().positive(),
  durationSeconds: z.number().positive(),
  deviceCapturedAt: z.string().nullable().optional(),
  parts: z
    .array(
      z.object({
        partNumber: z.number().int().positive(),
        etag: z.string().min(1),
      }),
    )
    .min(1),
});

export function OPTIONS(request: Request) {
  return corsPreflight(request);
}

export async function POST(
  request: Request,
  context: { params: Promise<{ proofId: string }> },
) {
  try {
    const user = await requirePermission("proof.create");
    const { proofId } = await context.params;
    const parsed = bodySchema.safeParse(await request.json());
    if (!parsed.success) {
      return withCors(request, jsonError(new Error("errors.proof.invalidUpload")));
    }
    const proof = await completeProofMultipartUpload(proofId, user.id, parsed.data);
    return withCors(
      request,
      Response.json({
        ok: true,
        proofId: proof?.id,
        status: proof?.status,
        durationSeconds: proof?.durationSeconds,
      }),
    );
  } catch (error) {
    return withCors(request, jsonError(error));
  }
}
