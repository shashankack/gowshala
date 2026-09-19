import { z } from "zod";

import { completeProofMultipartUpload } from "@/server/proof/service";
import { requirePermission } from "@/server/permissions/check";
import { getTranslator } from "@/i18n/server";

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

export async function POST(
  request: Request,
  context: { params: Promise<{ proofId: string }> },
) {
  const t = await getTranslator();
  let user;
  try {
    user = await requirePermission("proof.create");
  } catch {
    return Response.json({ error: t("errors.auth.loginFailed") }, { status: 401 });
  }

  const { proofId } = await context.params;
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
    const proof = await completeProofMultipartUpload(proofId, user.id, parsed.data);
    return Response.json({
      ok: true,
      proofId: proof?.id,
      status: proof?.status,
      durationSeconds: proof?.durationSeconds,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "errors.proof.failedUpload";
    const key = message.startsWith("errors.") ? message : "errors.proof.failedUpload";
    return Response.json({ error: t(key) }, { status: 400 });
  }
}
