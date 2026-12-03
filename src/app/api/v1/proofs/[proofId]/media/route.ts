import { withCors } from "@/server/api/http";
import { requireUser } from "@/server/auth/session";
import { userHasPermission } from "@/server/permissions/check";
import { verifyMediaTicket } from "@/server/proof/media-ticket";
import { getProofHead, getProofObject } from "@/server/proof/service";

function mediaCorsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
    "Access-Control-Allow-Headers": "Range, Content-Type",
    "Access-Control-Expose-Headers": "Content-Length, Content-Range, Accept-Ranges, Content-Type",
    "Access-Control-Max-Age": "86400",
  };
}

/** iPhone sends a CORS check before it will play a clip from this host. */
export function OPTIONS() {
  return new Response(null, { status: 204, headers: mediaCorsHeaders() });
}

/** Safari rejects `video/mp4;codecs=...` and will not play without a bare type. */
function videoContentType(mime: string | null | undefined, fallback?: string | null) {
  const raw = (mime || fallback || "video/mp4").split(";")[0]!.trim().toLowerCase();
  return raw.startsWith("video/") ? raw : "video/mp4";
}

/**
 * `bytes=START-END`, `bytes=START-`, or `bytes=-SUFFIX`.
 * Returns null when the header is absent, or "invalid" when it cannot be satisfied.
 */
function parseByteRange(
  header: string | null,
  size: number,
): { start: number; end: number } | "invalid" | null {
  if (!header) return null;
  if (size <= 0) return "invalid";
  // iOS sometimes sends more than one range. The first one is enough.
  const match = /^bytes=(\d*)-(\d*)$/i.exec(header.split(",")[0]!.trim());
  if (!match) return "invalid";
  const startRaw = match[1] ?? "";
  const endRaw = match[2] ?? "";
  if (startRaw === "" && endRaw === "") return "invalid";

  if (startRaw === "") {
    const suffix = Number(endRaw);
    if (!Number.isInteger(suffix) || suffix <= 0) return "invalid";
    const length = Math.min(suffix, size);
    return { start: size - length, end: size - 1 };
  }

  const start = Number(startRaw);
  if (!Number.isInteger(start) || start < 0 || start >= size) return "invalid";
  const end = endRaw === "" ? size - 1 : Number(endRaw);
  if (!Number.isInteger(end) || end < start) return "invalid";
  return { start, end: Math.min(end, size - 1) };
}

function mediaHeaders(contentType: string, size: number, range?: { start: number; end: number }) {
  const headers = new Headers();
  headers.set("Content-Type", contentType);
  headers.set("Accept-Ranges", "bytes");
  // no-store and gzip both make iOS refuse the file. no-transform stops a proxy from compressing it.
  headers.set("Cache-Control", "private, max-age=3600, no-transform");
  headers.set("Content-Disposition", "inline");
  for (const [key, value] of Object.entries(mediaCorsHeaders())) {
    headers.set(key, value);
  }
  if (range) {
    headers.set("Content-Range", `bytes ${range.start}-${range.end}/${size}`);
    headers.set("Content-Length", String(range.end - range.start + 1));
  } else {
    headers.set("Content-Length", String(size));
  }
  return headers;
}

async function serve(request: Request, proofId: string, method: "GET" | "HEAD") {
  const ticket = new URL(request.url).searchParams.get("ticket");
  const ticketOk = ticket ? await verifyMediaTicket(proofId, ticket) : false;
  const head = await getProofHead(proofId);
  if (!head) {
    return withCors(request, Response.json({ error: "errors.proof.notFound" }, { status: 404 }));
  }
  if (!ticketOk) {
    const user = await requireUser();
    const canReadAll = await userHasPermission(user.id, "proof.read");
    if (!canReadAll && head.proof.userId !== user.id) {
      return withCors(request, Response.json({ error: "errors.proof.forbidden" }, { status: 403 }));
    }
  }

  const size = head.object.size;
  const contentType = videoContentType(head.proof.mimeType, head.object.httpMetadata?.contentType);
  const range = parseByteRange(request.headers.get("range"), size);

  if (range === "invalid") {
    const headers = mediaHeaders(contentType, size);
    headers.set("Content-Range", `bytes */${size}`);
    return new Response(null, { status: 416, headers });
  }

  if (method === "HEAD") {
    return new Response(null, {
      status: range ? 206 : 200,
      headers: mediaHeaders(contentType, size, range ?? undefined),
    });
  }

  const result = await getProofObject(
    proofId,
    range ? { offset: range.start, length: range.end - range.start + 1 } : undefined,
  );
  if (!result) {
    return withCors(request, Response.json({ error: "errors.proof.notFound" }, { status: 404 }));
  }

  return new Response(result.object.body, {
    status: range ? 206 : 200,
    headers: mediaHeaders(contentType, size, range ?? undefined),
  });
}

export async function GET(
  request: Request,
  context: { params: Promise<{ proofId: string }> },
) {
  try {
    const { proofId } = await context.params;
    return await serve(request, proofId, "GET");
  } catch {
    return withCors(request, Response.json({ error: "errors.auth.loginFailed" }, { status: 401 }));
  }
}

export async function HEAD(
  request: Request,
  context: { params: Promise<{ proofId: string }> },
) {
  try {
    const { proofId } = await context.params;
    return await serve(request, proofId, "HEAD");
  } catch {
    return withCors(request, Response.json({ error: "errors.auth.loginFailed" }, { status: 401 }));
  }
}
