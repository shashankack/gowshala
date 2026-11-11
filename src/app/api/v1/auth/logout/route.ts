import { destroySession } from "@/server/auth/session";
import { jsonError, jsonOk } from "@/server/api/http";

export async function POST() {
  try {
    await destroySession();
    return jsonOk({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
