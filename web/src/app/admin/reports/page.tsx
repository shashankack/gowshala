import Link from "next/link";

import { Button } from "@/components/ui/button";
import { PageHeader, PageShell, Panel } from "@/components/layout/page-shell";
import { getTranslator } from "@/i18n/server";
import { requirePermissionMe } from "@/lib/api/auth";
import { apiData } from "@/lib/api/data";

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
};
type FinanceReport = {
  pendingExpenses: number;
  pendingRequests: number;
  todayApprovedTotal: number;
  approved7Total: number;
  approved30Total: number;
};

function TrendBars({
  rows,
  valueKey,
}: {
  rows: { dateKey: string; [k: string]: string | number }[];
  valueKey: string;
}) {
  const values = rows.map((r) => Number(r[valueKey] ?? 0));
  const max = Math.max(...values, 1);
  return (
    <div className="flex h-28 items-end gap-1">
      {rows.map((row) => {
        const value = Number(row[valueKey] ?? 0);
        const height = Math.max(4, Math.round((value / max) * 100));
        return (
          <div key={row.dateKey} className="flex min-w-0 flex-1 flex-col items-center gap-1">
            <div
              className="w-full rounded-t-md bg-primary/80"
              style={{ height: `${height}%` }}
              title={`${row.dateKey}: ${value}`}
            />
            <span className="truncate text-[10px] text-muted-foreground">
              {String(row.dateKey).slice(5)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default async function AdminReportsPage() {
  await requirePermissionMe("report.read");

  const t = await getTranslator();
  const [ops, milk, finance, opsTrend] = await Promise.all([
    apiData<OpsReport>("/api/v1/reports", { view: "ops" }),
    apiData<MilkReport>("/api/v1/reports", { view: "milk" }),
    apiData<FinanceReport>("/api/v1/reports", { view: "finance" }),
    apiData<TrendRow[]>("/api/v1/reports", { view: "opsTrend", days: "7" }),
  ]);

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
        <Panel>
          <p className="mb-3 text-sm font-semibold">{t("admin.reports.opsTrendHeading")}</p>
          <TrendBars rows={opsTrend} valueKey="rate" />
          <p className="mt-2 text-xs text-muted-foreground">{t("admin.reports.opsTrendHint")}</p>
        </Panel>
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
          <p className="mb-3 text-sm font-semibold">{t("admin.reports.milkTrendHeading")}</p>
          <TrendBars rows={milk.trend7} valueKey="totalLitres" />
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
      </section>
    </PageShell>
  );
}
