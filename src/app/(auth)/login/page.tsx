import Image from "next/image";
import { redirect } from "next/navigation";

import { AppTopBar } from "@/components/layout/brand-header";
import { PageShell, Panel } from "@/components/layout/page-shell";
import { AdminLoginForm } from "@/features/auth/login-forms";
import { EmployeeLoginSection } from "@/features/auth/employee-login-section";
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
      <AppTopBar />

      <div className="grid items-start gap-6 lg:grid-cols-2 lg:gap-8">
        <div className="space-y-0 overflow-hidden rounded-2xl animate-rise">
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-t-2xl bg-secondary">
            <Image
              src="/brand/login-hero.jpg"
              alt=""
              fill
              priority
              className="object-cover"
              sizes="(max-width: 1024px) 100vw, 50vw"
            />
          </div>
          <div className="hero-band rounded-b-2xl px-5 py-5 sm:px-6 sm:py-6">
            <p className="font-display text-2xl font-semibold leading-snug sm:text-3xl">
              {t("login.heroLine1")}
              <br />
              {t("login.heroLine2")}
            </p>
          </div>
        </div>

        <div className="space-y-6 animate-rise-delay-1">
          <div className="space-y-2">
            <p className="text-[0.7rem] font-bold uppercase tracking-[0.18em] text-muted-foreground">
              {t("login.welcomeEyebrow")}
            </p>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              {t("login.title")}
            </h1>
            <p className="text-sm text-muted-foreground sm:text-base">
              {bypass ? t("login.introDevBypass") : t("login.intro")}
            </p>
          </div>

          <Panel className="space-y-4">
            <div className="space-y-1">
              <p className="text-[0.7rem] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                {t("login.sectionAdminEyebrow")}
              </p>
              <h2 className="font-display text-xl font-semibold">{t("login.sectionAdminTitle")}</h2>
              <p className="text-sm text-muted-foreground">{t("login.sectionAdminHint")}</p>
            </div>
            <AdminLoginForm />
          </Panel>

          <Panel>
            <EmployeeLoginSection devBypass={bypass} />
          </Panel>
        </div>
      </div>
    </PageShell>
  );
}
