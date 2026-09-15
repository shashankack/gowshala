import { getAuthContext } from "@/server/permissions/check";

export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  return Response.json({
    user: {
      id: ctx.user.id,
      displayName: ctx.user.displayName,
      email: ctx.user.email,
    },
    roles: ctx.roles,
    permissions: ctx.permissions,
  });
}
