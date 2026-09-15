import { redirect } from "next/navigation";

import { AdminLoginForm, EmployeeLoginForm } from "@/features/auth/login-forms";
import { PageShell, Panel } from "@/components/layout/page-shell";
import { getSessionUser } from "@/server/auth/session";
import { getUserRoles } from "@/server/permissions/check";

export default async function LoginPage() {
  const user = await getSessionUser();
  if (user) {
    const roles = await getUserRoles(user.id);
    if (roles.includes("ADMIN")) redirect("/admin");
    if (roles.includes("SUPERVISOR")) redirect("/supervisor");
    redirect("/employee/today");
  }

  return (
    <PageShell width="wide">
      <div className="grid items-stretch gap-6 md:grid-cols-2 lg:gap-8">
        <Panel strong className="flex flex-col justify-center animate-rise min-h-[280px] md:min-h-[420px]">
          <div className="space-y-5">
            <p className="brand-mark font-display text-4xl font-semibold sm:text-5xl">Gowshala</p>
            <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
              Sign in to the farm system
            </h1>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
              Admins use email and password. Field staff use employee code or phone with a PIN.
            </p>
          </div>
        </Panel>

        <Panel className="animate-rise-delay-1 space-y-8">
          <div className="space-y-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary/80">Admin</p>
              <h2 className="font-display text-xl font-semibold">Email access</h2>
            </div>
            <AdminLoginForm />
          </div>
          <div className="border-t border-border/70 pt-8 space-y-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary/80">Employee</p>
              <h2 className="font-display text-xl font-semibold">PIN access</h2>
            </div>
            <EmployeeLoginForm />
          </div>
        </Panel>
      </div>
    </PageShell>
  );
}
