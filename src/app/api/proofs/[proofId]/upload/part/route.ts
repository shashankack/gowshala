import { uploadProofMultipartPart } from "@/server/proof/service";
import { requirePermission } from "@/server/permissions/check";
import { getTranslator } from "@/i18n/server";

export async function PUT(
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
  const url = new URL(request.url);
  const uploadId = url.searchParams.get("uploadId") ?? "";
  const key = url.searchParams.get("key") ?? "";
  const partNumber = Number(url.searchParams.get("partNumber"));

  try {
    const bytes = await request.arrayBuffer();
    const result = await uploadProofMultipartPart(proofId, user.id, {
      uploadId,
      key,
      partNumber,
      bytes,
    });
    return Response.json({ ok: true, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "errors.proof.failedUpload";
    const keyName = message.startsWith("errors.") ? message : "errors.proof.failedUpload";
    return Response.json({ error: t(keyName) }, { status: 400 });
  }
}
