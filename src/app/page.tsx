import Link from "next/link";

import { Button } from "@/components/ui/button";
import { PageShell, Panel } from "@/components/layout/page-shell";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { LocaleSwitcher } from "@/i18n/locale-switcher";
import { getTranslator } from "@/i18n/server";
import { getSessionUser } from "@/server/auth/session";

export const revalidate = 0;

export default async function Home() {
  const user = await getSessionUser();
  const t = await getTranslator();

  return (
    <PageShell>
      <div className="flex justify-end gap-2">
        <LocaleSwitcher size="sm" className="glass-panel rounded-full" />
        <ThemeToggle size="sm" className="glass-panel rounded-full" />
      </div>
      <Panel strong className="animate-rise">
        <div className="space-y-8">
          <div className="space-y-4">
            <p className="brand-mark font-display text-5xl font-semibold tracking-tight sm:text-6xl md:text-7xl">
              {t("common.brand")}
            </p>
            <h1 className="max-w-2xl font-display text-2xl font-semibold leading-snug text-foreground sm:text-3xl">
              {t("home.tagline")}
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              {user
                ? t("home.welcomeBack", { displayName: user.displayName })
                : t("home.guestSubtitle")}
            </p>
          </div>

          <nav className="flex flex-wrap gap-3 animate-rise-delay-1">
            {user ? (
              <>
                <Button asChild size="lg">
                  <Link href="/admin">{t("common.admin")}</Link>
                </Button>
                <span className="contents md:hidden">
                  <Button asChild variant="secondary" size="lg">
                    <Link href="/employee/today">{t("nav.employeeToday")}</Link>
                  </Button>
                </span>
              </>
            ) : (
              <Button asChild size="lg">
                <Link href="/login">{t("common.signIn")}</Link>
              </Button>
            )}
            <Button asChild variant="outline" size="lg">
              <Link href="/api/health">{t("common.health")}</Link>
            </Button>
          </nav>
        </div>
      </Panel>
    </PageShell>
  );
}
