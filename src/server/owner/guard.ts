import { redirect } from "next/navigation";

import type { SessionUser } from "@/server/auth/session";
import { requireOwner } from "@/server/permissions/check";

export async function requireOwnerPage(): Promise<SessionUser> {
  try {
    return await requireOwner();
  } catch {
    redirect("/login");
  }
}
