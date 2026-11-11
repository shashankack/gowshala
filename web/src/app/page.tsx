import { redirect } from "next/navigation";

import { getMe } from "@/lib/api/auth";

export const dynamic = "force-dynamic";

export default async function Home() {
  const me = await getMe();
  if (!me) redirect("/login");
  if (me.roles.includes("ADMIN") || me.roles.includes("SUPERVISOR")) redirect("/admin");
  if (me.roles.includes("GUEST")) redirect("/guest");
  redirect("/employee/today");
}
