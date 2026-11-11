import { jsonError, jsonOk } from "@/server/api/http";
import { getAuthContext } from "@/server/permissions/check";

export async function GET() {
  try {
    const ctx = await getAuthContext();
    if (!ctx) return jsonError(new Error("Unauthorized"));
    return jsonOk({
      user: {
        id: ctx.user.id,
        displayName: ctx.user.displayName,
        email: ctx.user.email,
        phone: ctx.user.phone,
        isActive: ctx.user.isActive,
      },
      roles: ctx.roles,
      permissions: ctx.permissions,
    });
  } catch (error) {
    return jsonError(error);
  }
}
