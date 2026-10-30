import { redirect } from "next/navigation";

import { WorkerLogin } from "@/features/auth/worker-login";
import { getSessionUser } from "@/server/auth/session";
import { getUserRoles } from "@/server/permissions/check";

export default async function LoginPage() {
  const user = await getSessionUser();
  if (user) {
    const roles = await getUserRoles(user.id);
    if (roles.includes("ADMIN") || roles.includes("SUPERVISOR")) redirect("/admin");
    redirect("/employee/today");
  }

  return <WorkerLogin showEmployee />;
}
