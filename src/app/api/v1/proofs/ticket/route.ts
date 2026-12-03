import { z } from "zod";

import { corsPreflight, jsonError, withCors } from "@/server/api/http";
import { requireUser } from "@/server/auth/session";
import { userHasPermission } from "@/server/permissions/check";
import { signMediaTicket } from "@/server/proof/media-ticket";
import { getProofHead } from "@/server/proof/service";

export function OPTIONS(request: Request) {
  return corsPreflight(request);
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const parsed = z.object({ proofId: z.string().min(1) }).safeParse(await request.json());
    if (!parsed.success) return withCors(request, jsonError(new Error("errors.proof.notFound")));

    const head = await getProofHead(parsed.data.proofId);
    if (!head) {
      return withCors(request, jsonError(new Error("errors.proof.notFound")));
    }
    const canReadAll = await userHasPermission(user.id, "proof.read");
    if (!canReadAll && head.proof.userId !== user.id) {
      return withCors(request, Response.json({ error: "errors.proof.forbidden" }, { status: 403 }));
    }

    const ticket = await signMediaTicket(parsed.data.proofId);
    const origin = new URL(request.url).origin;
    const url = `${origin}/api/v1/proofs/${encodeURIComponent(parsed.data.proofId)}/media?ticket=${encodeURIComponent(ticket)}`;
    return withCors(request, Response.json({ url }));
  } catch (error) {
    return withCors(request, jsonError(error));
  }
}
