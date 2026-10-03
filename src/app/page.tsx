import Image from "next/image";
import Link from "next/link";

import { AppTopBar } from "@/components/layout/brand-header";
import { PageShell, Panel } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { getTranslator } from "@/i18n/server";
import { getSessionUser } from "@/server/auth/session";
import { getUserRoles } from "@/server/permissions/check";

export const revalidate = 0;

export default async function Home() {
  const user = await getSessionUser();
  const t = await getTranslator();
  const roles = user ? await getUserRoles(user.id) : [];
  const isAdmin = roles.includes("ADMIN");
  const isSupervisor = roles.includes("SUPERVISOR");
  const isEmployee = roles.includes("EMPLOYEE");

  return (
    <PageShell width="wide">
      <AppTopBar />

      <div className="grid items-stretch gap-6 lg:grid-cols-2 lg:gap-8">
        <div className="overflow-hidden rounded-2xl animate-rise">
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
              {t("home.heroLine1")}
              <br />
              {t("home.heroLine2")}
            </p>
          </div>
        </div>

        <Panel strong className="flex flex-col justify-center animate-rise-delay-1">
          <div className="space-y-8">
            <div className="space-y-3">
              <p className="text-[0.7rem] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                {t("common.brand")}
              </p>
              <h1 className="max-w-xl font-display text-3xl font-semibold leading-snug text-foreground sm:text-4xl">
                {t("home.tagline")}
              </h1>
              <p className="max-w-lg text-base leading-relaxed text-muted-foreground">
                {user
                  ? t("home.welcomeBack", { displayName: user.displayName })
                  : t("home.guestSubtitle")}
              </p>
            </div>

            <nav className="flex flex-wrap gap-3">
              {user ? (
                <>
                  {isAdmin ? (
                    <Button asChild size="lg">
                      <Link href="/admin">{t("common.admin")}</Link>
                    </Button>
                  ) : null}
                  {isAdmin || isSupervisor ? (
                    <Button asChild size="lg" variant={isAdmin ? "secondary" : "default"}>
                      <Link href="/supervisor">{t("common.supervisor")}</Link>
                    </Button>
                  ) : null}
                  {isEmployee || isAdmin ? (
                    <span className="contents md:hidden">
                      <Button asChild variant="secondary" size="lg">
                        <Link href="/employee/today">{t("nav.employeeToday")}</Link>
                      </Button>
                    </span>
                  ) : null}
                  {roles.includes("GUEST") || isAdmin ? (
                    <Button asChild size="lg" variant="outline">
                      <Link href="/guest">{t("nav.guest")}</Link>
                    </Button>
                  ) : null}
                </>
              ) : (
                <Button asChild size="lg">
                  <Link href="/login">{t("home.ctaSignIn")}</Link>
                </Button>
              )}
            </nav>
          </div>
        </Panel>
      </div>
    </PageShell>
  );
}
