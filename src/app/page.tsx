import { redirect } from "next/navigation";

import { getSessionUser } from "@/server/auth/session";
import { getUserRoles } from "@/server/permissions/check";

export const revalidate = 0;

export default async function Home() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const roles = await getUserRoles(user.id);
  if (roles.includes("ADMIN") || roles.includes("SUPERVISOR")) redirect("/admin");
  if (roles.includes("GUEST")) redirect("/guest");
  redirect("/employee/today");
}
