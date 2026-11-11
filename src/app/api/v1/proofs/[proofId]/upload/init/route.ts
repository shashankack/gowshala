import { corsPreflight, jsonError, withCors } from "@/server/api/http";
import { requirePermission } from "@/server/permissions/check";
import { beginProofMultipartUpload } from "@/server/proof/service";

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
    const json = (await request.json()) as { mimeType?: string };
    const result = await beginProofMultipartUpload(
      proofId,
      user.id,
      json.mimeType ?? "video/webm",
    );
    return withCors(request, Response.json({ ok: true, ...result }));
  } catch (error) {
    return withCors(request, jsonError(error));
  }
}
