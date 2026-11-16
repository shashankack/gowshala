import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { AppTopBar } from "@/components/layout/brand-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { StatusAlert } from "@/components/ui/status-alert";
import { PageShell } from "@/components/layout/page-shell";
import { LanguageSettings } from "@/i18n/language-settings";
import { farmDateKey } from "@/lib/formatting/farm-time";
import { getTranslator } from "@/i18n/server";
import { getMe, hasPermission } from "@/lib/api/auth";
import { apiGet } from "@/lib/api/client";
import { apiDataOr } from "@/lib/api/data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/** Guest-safe read-only farm snapshot no staff, finance, or proof details. */
export default async function GuestPage() {
  const me = await getMe();
  if (!me) redirect("/login");

  const roles = me.roles;
  const isGuest = roles.includes("GUEST");
  const isStaff =
    roles.includes("ADMIN") || roles.includes("SUPERVISOR") || roles.includes("EMPLOYEE");

  if (!isGuest && !isStaff) redirect("/login");
  if (!hasPermission(me, "cow.read")) redirect("/login");

  const t = await getTranslator();
  const farmDate = farmDateKey();
  // No dedicated guest API yet: read the herd and today's milk with the caller's session.
  // Milk is optional (guests may lack milk.read), so it degrades to 0.
  const [cows, milk] = await Promise.all([
    apiDataOr<{ status: string }[]>("/api/v1/cows", { view: "list" }, []),
    apiGet<{ summary: { dailyTotal: number } }>("/api/v1/milk", { view: "day", date: farmDate }).catch(
      () => ({ summary: { dailyTotal: 0 } }),
    ),
  ]);
  const activeHerd = cows.filter((c) => c.status === "ACTIVE").length;
  const dailyTotal = milk.summary.dailyTotal;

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
        <Card className="gap-0 p-4 sm:p-6">
          <p className="text-[0.7rem] font-bold uppercase tracking-[0.14em] text-muted-foreground">
            {t("guest.statHerd")}
          </p>
          <p className="mt-2 font-display text-3xl font-semibold tabular-nums">{activeHerd}</p>
        </Card>
        <Card className="gap-0 p-4 sm:p-6">
          <p className="text-[0.7rem] font-bold uppercase tracking-[0.14em] text-muted-foreground">
            {t("guest.statMilk")}
          </p>
          <p className="mt-2 font-display text-3xl font-semibold tabular-nums">
            {dailyTotal.toFixed(1)} L
          </p>
        </Card>
      </div>

      <StatusAlert tone="info" className="animate-rise-delay-1">
        {t("guest.privacyNote")}
      </StatusAlert>

      <LanguageSettings />
    </PageShell>
  );
}
