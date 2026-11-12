import { corsPreflight, withCors } from "@/server/api/http";
import { requireUser } from "@/server/auth/session";
import { userHasPermission } from "@/server/permissions/check";
import { getProofObject } from "@/server/proof/service";

export function OPTIONS(request: Request) {
  return corsPreflight(request);
}

export async function GET(
  request: Request,
  context: { params: Promise<{ proofId: string }> },
) {
  try {
    const user = await requireUser();
    const { proofId } = await context.params;
    const result = await getProofObject(proofId);
    if (!result) {
      return withCors(request, Response.json({ error: "errors.proof.notFound" }, { status: 404 }));
    }

    const { proof, object } = result;
    const canReadAll = await userHasPermission(user.id, "proof.read");
    if (!canReadAll && proof.userId !== user.id) {
      return withCors(request, Response.json({ error: "errors.proof.forbidden" }, { status: 403 }));
    }

    const headers = new Headers();
    headers.set("Content-Type", proof.mimeType || object.httpMetadata?.contentType || "video/webm");
    headers.set("Cache-Control", "private, no-store");
    if (object.size != null) headers.set("Content-Length", String(object.size));
    return withCors(request, new Response(object.body, { status: 200, headers }));
  } catch {
    return withCors(request, Response.json({ error: "errors.auth.loginFailed" }, { status: 401 }));
  }
}
