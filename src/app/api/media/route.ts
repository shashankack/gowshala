import { requireAnyPermission } from "@/server/permissions/check";
import { readStoredObject } from "@/server/worker/service";

export async function GET(request: Request) {
  try {
    await requireAnyPermission(["cow.read", "task.verify", "proof.read", "task.complete"]);
  } catch {
    return new Response("Unauthorized", { status: 401 });
  }

  const key = new URL(request.url).searchParams.get("key") ?? "";
  const object = await readStoredObject(key);
  if (!object) return new Response("Not found", { status: 404 });

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("cache-control", "private, max-age=3600");
  return new Response(object.body, { headers });
}
