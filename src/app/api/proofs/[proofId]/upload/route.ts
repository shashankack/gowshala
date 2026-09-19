import { uploadAndConfirmProof } from "@/server/proof/service";
import { requirePermission } from "@/server/permissions/check";
import { getTranslator } from "@/i18n/server";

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
  if (!proofId) {
    return Response.json({ error: t("errors.proof.notFound") }, { status: 404 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: t("errors.proof.invalidUpload") }, { status: 400 });
  }

  const video = form.get("video");
  if (!(video instanceof File)) {
    return Response.json({ error: t("errors.proof.videoRequired") }, { status: 400 });
  }

  const durationRaw = form.get("durationSeconds");
  const durationSeconds = Number(durationRaw);
  const deviceCapturedAt = String(form.get("deviceCapturedAt") ?? "") || null;

  try {
    const bytes = await video.arrayBuffer();
    const proof = await uploadAndConfirmProof(
      proofId,
      user.id,
      {
        bytes,
        mimeType: video.type || "video/webm",
        sizeBytes: video.size,
      },
      { durationSeconds, deviceCapturedAt },
    );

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
