import { corsPreflight, jsonError, withCors } from "@/server/api/http";
import { requirePermission } from "@/server/permissions/check";
import { uploadProofMultipartPart } from "@/server/proof/service";

export function OPTIONS(request: Request) {
  return corsPreflight(request);
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ proofId: string }> },
) {
  try {
    const user = await requirePermission("proof.create");
    const { proofId } = await context.params;
    const url = new URL(request.url);
    const result = await uploadProofMultipartPart(proofId, user.id, {
      uploadId: url.searchParams.get("uploadId") ?? "",
      key: url.searchParams.get("key") ?? "",
      partNumber: Number(url.searchParams.get("partNumber")),
      bytes: await request.arrayBuffer(),
    });
    return withCors(request, Response.json({ ok: true, ...result }));
  } catch (error) {
    return withCors(request, jsonError(error));
  }
}
