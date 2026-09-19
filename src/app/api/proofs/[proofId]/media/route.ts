import { getProofObject } from "@/server/proof/service";
import { userHasPermission } from "@/server/permissions/check";
import { getTranslator } from "@/i18n/server";
import { requireUser } from "@/server/auth/session";

export async function GET(
  _request: Request,
  context: { params: Promise<{ proofId: string }> },
) {
  const t = await getTranslator();
  let user;
  try {
    user = await requireUser();
  } catch {
    return Response.json({ error: t("errors.auth.loginFailed") }, { status: 401 });
  }

  const { proofId } = await context.params;
  const result = await getProofObject(proofId);
  if (!result) {
    return Response.json({ error: t("errors.proof.notFound") }, { status: 404 });
  }

  const { proof, object } = result;
  const canReadAll = await userHasPermission(user.id, "proof.read");
  if (!canReadAll && proof.userId !== user.id) {
    return Response.json({ error: t("errors.proof.forbidden") }, { status: 403 });
  }

  const headers = new Headers();
  headers.set("Content-Type", proof.mimeType || object.httpMetadata?.contentType || "video/webm");
  headers.set("Cache-Control", "private, no-store");
  if (object.size != null) headers.set("Content-Length", String(object.size));

  return new Response(object.body, { status: 200, headers });
}
