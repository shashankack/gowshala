import Link from "next/link";
import { redirect } from "next/navigation";

import { AppTopBar } from "@/components/layout/brand-header";
import { Button } from "@/components/ui/button";
import { PageShell, Panel } from "@/components/layout/page-shell";
import { LanguageSettings } from "@/i18n/language-settings";
import { farmDateKey } from "@/lib/formatting/farm-time";
import { getTranslator } from "@/i18n/server";
import { getSessionUser } from "@/server/auth/session";
import { getUserRoles, requirePermission } from "@/server/permissions/check";
import { listCows } from "@/server/cows/service";
import { getFarmMilkDaySummary } from "@/server/milk/service";

/** Guest-safe read-only farm snapshot no staff, finance, or proof details. */
export default async function GuestPage() {
  const session = await getSessionUser();
  if (!session) redirect("/login");

  const roles = await getUserRoles(session.id);
  const isGuest = roles.includes("GUEST");
  const isStaff =
    roles.includes("ADMIN") || roles.includes("SUPERVISOR") || roles.includes("EMPLOYEE");

  if (!isGuest && !isStaff) redirect("/login");

  try {
    await requirePermission("cow.read");
  } catch {
    redirect("/login");
  }

  const t = await getTranslator();
  const farmDate = farmDateKey();
  const [cows, milk] = await Promise.all([listCows(), getFarmMilkDaySummary(farmDate)]);
  const activeHerd = cows.filter((c) => c.status === "ACTIVE").length;

  return (
    <PageShell width="narrow">
      <AppTopBar
        trailing={
          <Button asChild size="sm" variant="outline">
            <Link href="/">{t("guest.backHome")}</Link>
          </Button>
        }
      />

      <div className="space-y-2 animate-rise">
        <p className="text-[0.7rem] font-bold uppercase tracking-[0.16em] text-muted-foreground">
          {t("guest.eyebrow")}
        </p>
        <h1 className="font-display text-3xl font-semibold tracking-tight">{t("guest.title")}</h1>
        <p className="text-sm text-muted-foreground">
          {t("guest.description", { farmDate })}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 animate-rise-delay-1">
        <Panel>
          <p className="text-[0.7rem] font-bold uppercase tracking-[0.14em] text-muted-foreground">
            {t("guest.statHerd")}
          </p>
          <p className="mt-2 font-display text-3xl font-semibold tabular-nums">{activeHerd}</p>
        </Panel>
        <Panel>
          <p className="text-[0.7rem] font-bold uppercase tracking-[0.14em] text-muted-foreground">
            {t("guest.statMilk")}
          </p>
          <p className="mt-2 font-display text-3xl font-semibold tabular-nums">
            {milk.dailyTotal.toFixed(1)} L
          </p>
        </Panel>
      </div>

      <Panel className="animate-rise-delay-1">
        <p className="text-sm leading-relaxed text-muted-foreground">{t("guest.privacyNote")}</p>
      </Panel>

      <LanguageSettings />
    </PageShell>
  );
}
