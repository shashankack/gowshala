import Link from "next/link";
import { redirect } from "next/navigation";
import { ClipboardList, Droplets, Eye, IndianRupee, BarChart3, MapPin, Milk, Users } from "lucide-react";
import type { ComponentType } from "react";

import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader, PageShell } from "@/components/layout/page-shell";
import { getTranslator } from "@/i18n/server";
import { listCows } from "@/server/cows/service";
import { listEmployees } from "@/server/employees/service";
import { listLocations } from "@/server/locations/service";
import { requirePermission } from "@/server/permissions/check";
import { getFinanceSummary } from "@/server/finance/service";
import { getFarmMilkDaySummary } from "@/server/milk/service";
import { listTemplates } from "@/server/tasks/service";
import { farmDateKey } from "@/lib/formatting/farm-time";
import { cn } from "@/lib/utils";

export default async function AdminPage() {
  let user;
  try {
    user = await requirePermission("settings.manage");
  } catch {
    redirect("/login");
  }

  const t = await getTranslator();

  const [employees, locations, cows, templates, milkToday, finance] = await Promise.all([
    listEmployees(),
    listLocations(),
    listCows(),
    listTemplates(),
    getFarmMilkDaySummary(farmDateKey()),
    getFinanceSummary(),
  ]);

  const activeStaff = employees.filter((e) => e.employmentStatus === "ACTIVE").length;
  const activeSheds = locations.filter((l) => l.isActive).length;
  const activeHerd = cows.filter((c) => c.status === "ACTIVE").length;
  const activeRoutines = templates.filter((tpl) => tpl.isActive).length;

  const needsSetup = activeStaff === 0 || activeHerd === 0 || activeSheds === 0 || activeRoutines === 0;

  const actions = [
    {
      href: "/supervisor",
      title: t("admin.dashboard.actionOpsTitle"),
      hint: t("admin.dashboard.actionOpsHint"),
      countLabel: t("admin.dashboard.actionOpsCount"),
      icon: Eye,
    },
    {
      href: "/admin/milk",
      title: t("admin.dashboard.actionMilkTitle"),
      hint: t("admin.dashboard.actionMilkHint"),
      countLabel: t("admin.dashboard.actionMilkCount", {
        litres: milkToday.dailyTotal.toFixed(1),
      }),
      icon: Droplets,
    },
    {
      href: "/admin/finance",
      title: t("admin.dashboard.actionFinanceTitle"),
      hint: t("admin.dashboard.actionFinanceHint"),
      countLabel: t("admin.dashboard.actionFinanceCount", {
        pending: finance.pendingExpenseCount + finance.pendingRequestCount,
      }),
      icon: IndianRupee,
    },
    {
      href: "/admin/reports",
      title: t("admin.dashboard.actionReportsTitle"),
      hint: t("admin.dashboard.actionReportsHint"),
      countLabel: t("admin.dashboard.actionReportsCount"),
      icon: BarChart3,
    },
    {
      href: "/admin/employees",
      title: t("admin.dashboard.actionPeopleTitle"),
      hint: t("admin.dashboard.actionPeopleHint"),
      countLabel: t("admin.dashboard.actionPeopleCount", { count: activeStaff }),
      icon: Users,
    },
    {
      href: "/admin/cows",
      title: t("admin.dashboard.actionHerdTitle"),
      hint: t("admin.dashboard.actionHerdHint"),
      countLabel: t("admin.dashboard.actionHerdCount", { count: activeHerd }),
      icon: Milk,
    },
    {
      href: "/admin/locations",
      title: t("admin.dashboard.actionShedsTitle"),
      hint: t("admin.dashboard.actionShedsHint"),
      countLabel: t("admin.dashboard.actionShedsCount", { count: activeSheds }),
      icon: MapPin,
    },
    {
      href: "/admin/tasks",
      title: t("admin.dashboard.actionWorkTitle"),
      hint: t("admin.dashboard.actionWorkHint"),
      countLabel: t("admin.dashboard.actionWorkCount", { count: activeRoutines }),
      icon: ClipboardList,
    },
  ] as const;

  return (
    <PageShell>
      <PageHeader
        eyebrow={t("admin.dashboard.eyebrow")}
        title={t("admin.dashboard.title")}
        description={t("admin.dashboard.description", { displayName: user.displayName })}
      />

      {needsSetup ? (
        <EmptyState
          className="animate-rise-delay-1"
          title={t("admin.dashboard.setupTitle")}
          hint={t("admin.dashboard.setupHint")}
        />
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 animate-rise-delay-1">
        {actions.map((action) => (
          <ActionCard key={action.href} {...action} />
        ))}
      </div>
    </PageShell>
  );
}

function ActionCard({
  href,
  title,
  hint,
  countLabel,
  icon: Icon,
}: {
  href: string;
  title: string;
  hint: string;
  countLabel: string;
  icon: ComponentType<{ className?: string }>;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "stat-tile glass-panel group flex flex-col gap-4 rounded-2xl p-5 sm:p-6",
        "transition-colors hover:border-primary/35",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="flex size-11 items-center justify-center rounded-xl bg-primary/15 text-primary">
          <Icon className="size-5" />
        </span>
        <span className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          {countLabel}
        </span>
      </div>
      <div className="space-y-1.5">
        <h2 className="font-display text-xl font-semibold tracking-tight group-hover:text-primary">
          {title}
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">{hint}</p>
      </div>
    </Link>
  );
}
