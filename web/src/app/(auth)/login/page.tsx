import { redirect } from "next/navigation";

import { WorkerLogin } from "@/features/auth/worker-login";
import { getMe } from "@/lib/api/auth";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const me = await getMe();
  if (me) {
    if (me.roles.includes("ADMIN") || me.roles.includes("SUPERVISOR")) redirect("/admin");
    if (me.roles.includes("GUEST")) redirect("/guest");
    redirect("/employee/today");
  }

  return <WorkerLogin showEmployee />;
}
