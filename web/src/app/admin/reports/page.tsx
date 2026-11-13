import Link from "next/link";

import { DayCalendar } from "@/components/admin/day-calendar";
import { CategoryBars, ColumnChart, StatusDonut } from "@/components/admin/charts";
import { Button } from "@/components/ui/button";
import { PageHeader, PageShell, Panel } from "@/components/layout/page-shell";
import { getTranslator } from "@/i18n/server";
import { afterGate, requirePermissionMe } from "@/lib/api/auth";
import { apiData } from "@/lib/api/data";
import { readFarmDate } from "@/lib/formatting/farm-time";

export const dynamic = "force-dynamic";

type TrendRow = { dateKey: string; [k: string]: string | number };
type OpsReport = {
  dateKey: string;
  total: number;
  done: number;
  pending: number;
  counts: { overdue: number };
};
type MilkReport = {
  morningLitres: number;
  eveningLitres: number;
  dailyTotal: number;
  total7: number;
  trend7: TrendRow[];
  trend30?: TrendRow[];
};
type FinanceReport = {
  pendingExpenses: number;
  pendingRequests: number;
  todayApprovedTotal: number;
  approved7Total: number;
  approved30Total: number;
  daily?: TrendRow[];
  byCategory?: { name: string; total: number }[];
};

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams?: Promise<{ date?: string }>;
}) {
  const query = searchParams ? await searchParams : {};
  const date = readFarmDate(query.date);
  const reportPromise = afterGate(
    requirePermissionMe("report.read"),
    Promise.all([
      apiData<OpsReport>("/api/v1/reports", { view: "ops", date }),
      apiData<MilkReport>("/api/v1/reports", { view: "milk", date }),
      apiData<FinanceReport>("/api/v1/reports", { view: "finance" }),
      apiData<TrendRow[]>("/api/v1/reports", { view: "opsTrend", days: "14", date }),
    ]),
  );
  const t = await getTranslator();
  const [ops, milk, finance, opsTrend] = await reportPromise;

  return (
    <PageShell>
      <PageHeader
        eyebrow={t("admin.reports.eyebrow")}
        title={t("admin.reports.title")}
        description={t("admin.reports.description", { dateKey: ops.dateKey })}
        actions={
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/audit">{t("nav.audit")}</Link>
          </Button>
        }
      />

      <DayCalendar
        date={date}
        marked={(milk.trend30 ?? milk.trend7).filter((row) => Number(row.totalLitres ?? 0) > 0).map((row) => row.dateKey)}
      />

      <section className="space-y-3 animate-rise-delay-1">
        <h2 className="font-display text-lg font-semibold">{t("admin.reports.opsHeading")}</h2>
        <div className="grid gap-4 sm:grid-cols-4">
          <Panel>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {t("admin.reports.opsTotal")}
            </p>
            <p className="mt-2 font-display text-3xl font-semibold tabular-nums">{ops.total}</p>
          </Panel>
          <Panel>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {t("admin.reports.opsDone")}
            </p>
            <p className="mt-2 font-display text-3xl font-semibold tabular-nums text-primary">
              {ops.done}
            </p>
          </Panel>
          <Panel>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {t("admin.reports.opsOverdue")}
            </p>
            <p className="mt-2 font-display text-3xl font-semibold tabular-nums">
              {ops.counts.overdue}
            </p>
          </Panel>
          <Panel>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {t("admin.reports.opsPending")}
            </p>
            <p className="mt-2 font-display text-3xl font-semibold tabular-nums">{ops.pending}</p>
          </Panel>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel>
            <p className="mb-3 text-sm font-semibold">{t("admin.reports.taskMix")}</p>
            <StatusDonut
              slices={[
                { label: t("admin.reports.opsDone"), value: ops.done, tone: "primary" },
                { label: t("admin.reports.opsOverdue"), value: ops.counts.overdue, tone: "danger" },
                { label: t("admin.reports.opsPending"), value: Math.max(ops.pending - ops.counts.overdue, 0), tone: "accent" },
              ]}
            />
          </Panel>
          <Panel>
            <p className="mb-3 text-sm font-semibold">{t("admin.reports.opsTrendHeading")}</p>
            <ColumnChart rows={opsTrend} valueKey="rate" format="percent" highlight={date} />
            <p className="mt-2 text-xs text-muted-foreground">{t("admin.reports.opsTrendHint")}</p>
          </Panel>
        </div>
      </section>

      <section className="space-y-3 animate-rise-delay-1">
        <h2 className="font-display text-lg font-semibold">{t("admin.reports.milkHeading")}</h2>
        <div className="grid gap-4 sm:grid-cols-4">
          <Panel>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {t("admin.reports.milkMorning")}
            </p>
            <p className="mt-2 font-display text-3xl font-semibold tabular-nums">
              {milk.morningLitres.toFixed(1)}
            </p>
          </Panel>
          <Panel>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {t("admin.reports.milkEvening")}
            </p>
            <p className="mt-2 font-display text-3xl font-semibold tabular-nums">
              {milk.eveningLitres.toFixed(1)}
            </p>
          </Panel>
          <Panel>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {t("admin.reports.milkToday")}
            </p>
            <p className="mt-2 font-display text-3xl font-semibold tabular-nums text-primary">
              {milk.dailyTotal.toFixed(1)}
            </p>
          </Panel>
          <Panel>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {t("admin.reports.milk7d")}
            </p>
            <p className="mt-2 font-display text-3xl font-semibold tabular-nums">
              {milk.total7.toFixed(1)}
            </p>
          </Panel>
        </div>
        <Panel>
          <p className="mb-1 text-sm font-semibold">{t("admin.reports.milkTrend30")}</p>
          <ColumnChart rows={milk.trend30 ?? milk.trend7} valueKey="totalLitres" format="litre" highlight={date} />
        </Panel>
      </section>

      <section className="space-y-3 animate-rise-delay-1">
        <h2 className="font-display text-lg font-semibold">{t("admin.reports.financeHeading")}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Panel>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {t("admin.reports.financePending")}
            </p>
            <p className="mt-2 font-display text-3xl font-semibold tabular-nums">
              {finance.pendingExpenses + finance.pendingRequests}
            </p>
          </Panel>
          <Panel>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {t("admin.reports.financeToday")}
            </p>
            <p className="mt-2 font-display text-3xl font-semibold tabular-nums text-primary">
              ₹{finance.todayApprovedTotal.toFixed(0)}
            </p>
          </Panel>
          <Panel>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {t("admin.reports.finance7d")}
            </p>
            <p className="mt-2 font-display text-3xl font-semibold tabular-nums">
              ₹{finance.approved7Total.toFixed(0)}
            </p>
          </Panel>
          <Panel>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {t("admin.reports.finance30d")}
            </p>
            <p className="mt-2 font-display text-3xl font-semibold tabular-nums">
              ₹{finance.approved30Total.toFixed(0)}
            </p>
          </Panel>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel>
            <p className="mb-3 text-sm font-semibold">{t("admin.reports.spendDaily")}</p>
            <ColumnChart rows={finance.daily ?? []} valueKey="total" format="rupee" highlight={date} />
          </Panel>
          <Panel>
            <p className="mb-3 text-sm font-semibold">{t("admin.reports.spendHeading")}</p>
            <CategoryBars rows={finance.byCategory ?? []} />
          </Panel>
        </div>
      </section>
    </PageShell>
  );
}
