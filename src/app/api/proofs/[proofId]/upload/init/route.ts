import { beginProofMultipartUpload } from "@/server/proof/service";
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
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return Response.json({ error: t("errors.proof.invalidUpload") }, { status: 400 });
  }

  const mimeType =
    typeof json === "object" && json && "mimeType" in json
      ? String((json as { mimeType?: string }).mimeType ?? "video/webm")
      : "video/webm";

  try {
    const result = await beginProofMultipartUpload(proofId, user.id, mimeType);
    return Response.json({ ok: true, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "errors.proof.failedUpload";
    const key = message.startsWith("errors.") ? message : "errors.proof.failedUpload";
    return Response.json({ error: t(key) }, { status: 400 });
  }
}
