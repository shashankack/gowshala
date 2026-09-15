import { redirect } from "next/navigation";

import { AdminLoginForm } from "@/features/auth/login-forms";
import { EmployeeLoginSection } from "@/features/auth/employee-login-section";
import { PageShell, Panel } from "@/components/layout/page-shell";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { LocaleSwitcher } from "@/i18n/locale-switcher";
import { getTranslator } from "@/i18n/server";
import { isEmployeeUiDevBypass } from "@/lib/env/runtime";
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

  const bypass = isEmployeeUiDevBypass();
  const t = await getTranslator();

  return (
    <PageShell width="wide">
      <div className="flex justify-end gap-2">
        <LocaleSwitcher size="sm" className="glass-panel rounded-full" />
        <ThemeToggle size="sm" className="glass-panel rounded-full" />
      </div>
      <div className="grid items-stretch gap-6 md:grid-cols-2 lg:gap-8">
        <Panel strong className="flex flex-col justify-center animate-rise min-h-[280px] md:min-h-[420px]">
          <div className="space-y-5">
            <p className="brand-mark font-display text-4xl font-semibold sm:text-5xl">{t("common.brand")}</p>
            <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
              {t("login.title")}
            </h1>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
              {bypass ? t("login.introDevBypass") : t("login.intro")}
            </p>
          </div>
        </Panel>

        <Panel className="animate-rise-delay-1 space-y-8">
          <div className="space-y-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary/80">
                {t("login.sectionAdminEyebrow")}
              </p>
              <h2 className="font-display text-xl font-semibold">{t("login.sectionAdminTitle")}</h2>
            </div>
            <AdminLoginForm />
          </div>

          <EmployeeLoginSection devBypass={bypass} />
        </Panel>
      </div>
    </PageShell>
  );
}
