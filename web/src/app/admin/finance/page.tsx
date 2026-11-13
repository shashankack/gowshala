import type { ComponentProps } from "react";
import { redirect } from "next/navigation";

import { CategoryBars, ColumnChart } from "@/components/admin/charts";
import { Card } from "@/components/ui/card";
import { StatusAlert } from "@/components/ui/status-alert";
import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader, PageShell, Panel } from "@/components/layout/page-shell";
import { DecisionButtons, AdminExpenseSetup } from "@/features/finance/forms";
import { getTranslator } from "@/i18n/server";
import { afterGate, hasPermission, requireMe } from "@/lib/api/auth";
import { apiGet } from "@/lib/api/client";

export const dynamic = "force-dynamic";

type SetupProps = ComponentProps<typeof AdminExpenseSetup>;

type PendingExpense = {
  id: string;
  amount: number;
  categoryName: string;
  submitterName: string;
  expenseDate: string;
  description: string;
};
type PendingRequest = {
  id: string;
  title: string;
  typeName: string;
  amount: number | null;
  submitterName: string;
  priority: string;
  description: string;
};
type RecentExpense = {
  id: string;
  amount: number;
  status: string;
  submitterName: string;
  categoryName: string;
  description: string;
};
type RecentRequest = {
  id: string;
  title: string;
  status: string;
  submitterName: string;
  typeName: string;
  amount: number | null;
};
type AdminFinanceResponse = {
  pendingExpenses: PendingExpense[];
  pendingRequests: PendingRequest[];
  recent: { expenses: RecentExpense[]; requests: RecentRequest[] };
  summary: {
    pendingExpenseCount: number;
    pendingRequestCount: number;
    todayApprovedTotal: number;
  };
  categories: SetupProps["categories"];
  presets: SetupProps["presets"];
  settings: { expenseCustomAllowed: boolean };
  spend?: {
    daily: { dateKey: string; total: number }[];
    byCategory: { name: string; total: number }[];
  };
};

function statusLabel(t: (key: string) => string, status: string) {
  const key = `finance.status.${status}`;
  const label = t(key);
  return label === key ? status : label;
}

function statusClass(status: string) {
  if (status === "APPROVED") return "bg-primary/10 text-primary";
  if (status === "REJECTED") return "bg-destructive/10 text-destructive";
  return "bg-secondary text-secondary-foreground";
}

export default async function AdminFinancePage({
  searchParams,
}: {
  searchParams?: Promise<{ error?: string }>;
}) {
  const session = requireMe();
  const financePromise = afterGate(
    session,
    apiGet<AdminFinanceResponse>("/api/v1/finance", { view: "admin" }),
  );
  const me = await session;
  if (!hasPermission(me, "expense.read") && !hasPermission(me, "request.read")) {
    void financePromise.catch(() => undefined);
    redirect("/login");
  }

  const t = await getTranslator();
  const params = searchParams ? await searchParams : {};
  const errorKey = params.error?.startsWith("errors.") ? params.error : null;

  const canApproveExpense = hasPermission(me, "expense.approve");
  const canRejectExpense = hasPermission(me, "expense.reject");
  const canApproveRequest = hasPermission(me, "request.approve");
  const canRejectRequest = hasPermission(me, "request.reject");
  const canManageSetup = hasPermission(me, "settings.manage") || canApproveExpense;

  const { summary, pendingExpenses, pendingRequests, recent, categories, presets, settings, spend } =
    await financePromise;
  const waiting = pendingExpenses.length + pendingRequests.length;

  return (
    <PageShell width="wide">
      <PageHeader
        eyebrow={t("admin.finance.eyebrow")}
        title={t("admin.finance.title")}
        description={t("admin.finance.description")}
      />

      {errorKey ? (
        <StatusAlert tone="error">{t(errorKey)}</StatusAlert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-3 animate-rise-delay-1">
        <Card className="gap-0 p-4 sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            {t("admin.finance.statPendingExpenses")}
          </p>
          <p className="mt-2 font-display text-3xl font-semibold tabular-nums">
            {summary.pendingExpenseCount}
          </p>
        </Card>
        <Card className="gap-0 p-4 sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            {t("admin.finance.statPendingRequests")}
          </p>
          <p className="mt-2 font-display text-3xl font-semibold tabular-nums">
            {summary.pendingRequestCount}
          </p>
        </Card>
        <Card className="gap-0 p-4 sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            {t("admin.finance.statTodayApproved")}
          </p>
          <p className="mt-2 font-display text-3xl font-semibold tabular-nums text-primary">
            ₹{summary.todayApprovedTotal.toFixed(0)}
          </p>
        </Card>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(18rem,0.8fr)]">
      <Panel className="!p-0 overflow-hidden">
        <div className="border-b border-border/60 px-4 py-3 sm:px-6">
          <h2 className="font-display text-lg font-semibold">
            {t("admin.finance.queueHeading", { count: waiting })}
          </h2>
        </div>
        {waiting === 0 ? (
          <div className="px-4 py-6 sm:px-6">
            <EmptyState
              title={t("admin.finance.emptyPendingExpensesTitle")}
              hint={t("admin.finance.emptyPendingExpensesHint")}
            />
          </div>
        ) : (
          <ul className="divide-y divide-border/50">
            {pendingExpenses.map((item) => (
              <li key={item.id} className="space-y-3 px-4 py-4 sm:px-6">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                      {t("finance.kindExpense")} · {item.categoryName}
                    </p>
                    <p className="mt-1 font-medium">{item.description}</p>
                    <p className="text-sm text-muted-foreground">
                      {item.submitterName} · {item.expenseDate}
                    </p>
                  </div>
                  <p className="shrink-0 font-display text-2xl font-semibold tabular-nums">
                    ₹{Math.round(item.amount)}
                  </p>
                </div>
                {canApproveExpense || canRejectExpense ? (
                  <DecisionButtons kind="expense" id={item.id} />
                ) : null}
              </li>
            ))}
            {pendingRequests.map((item) => (
              <li key={item.id} className="space-y-3 px-4 py-4 sm:px-6">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                      {t("finance.kindRequest")} · {item.typeName} · {t(`finance.priority.${item.priority}`)}
                    </p>
                    <p className="mt-1 font-medium">{item.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {item.submitterName} · {item.description}
                    </p>
                  </div>
                  {item.amount != null ? (
                    <p className="shrink-0 font-display text-2xl font-semibold tabular-nums">
                      ₹{Math.round(item.amount)}
                    </p>
                  ) : null}
                </div>
                {canApproveRequest || canRejectRequest ? (
                  <DecisionButtons kind="request" id={item.id} />
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <div className="space-y-4">
        <Panel>
          <h2 className="font-display text-lg font-semibold">{t("admin.reports.spendHeading")}</h2>
          <div className="mt-4">
            <CategoryBars rows={spend?.byCategory ?? []} />
          </div>
        </Panel>
        <Panel>
          <h2 className="font-display text-lg font-semibold">{t("admin.reports.spendDaily")}</h2>
          <ColumnChart rows={(spend?.daily ?? []).slice(-14)} valueKey="total" format="rupee" />
        </Panel>
        <Panel className="!p-0 overflow-hidden">
          <div className="border-b border-border/60 px-4 py-3 sm:px-6">
            <h2 className="font-display text-lg font-semibold">{t("admin.finance.recentHeading")}</h2>
          </div>
          {recent.expenses.length === 0 && recent.requests.length === 0 ? (
            <div className="px-4 py-6 sm:px-6">
              <EmptyState
                title={t("admin.finance.emptyRecentTitle")}
                hint={t("admin.finance.emptyRecentHint")}
              />
            </div>
          ) : (
            <ul className="divide-y divide-border/50">
              {recent.expenses.slice(0, 6).map((item) => (
                <li key={`e-${item.id}`} className="flex items-start justify-between gap-3 px-4 py-3 sm:px-6">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{item.description}</p>
                    <p className="text-sm text-muted-foreground">
                      {item.submitterName} · {item.categoryName}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-semibold tabular-nums">₹{Math.round(item.amount)}</p>
                    <span className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[0.65rem] font-semibold ${statusClass(item.status)}`}>
                      {statusLabel(t, item.status)}
                    </span>
                  </div>
                </li>
              ))}
              {recent.requests.slice(0, 4).map((item) => (
                <li key={`r-${item.id}`} className="flex items-start justify-between gap-3 px-4 py-3 sm:px-6">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{item.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {item.submitterName} · {item.typeName}
                    </p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[0.65rem] font-semibold ${statusClass(item.status)}`}>
                    {statusLabel(t, item.status)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
      </div>

      {canManageSetup ? (
        <details className="rounded-[1.4rem] bg-card px-4 py-3 ring-1 ring-foreground/10 sm:px-6">
          <summary className="cursor-pointer font-display text-lg font-semibold">
            {t("admin.finance.setupHeading")}
          </summary>
          <div className="pt-4">
            <AdminExpenseSetup
              categories={categories}
              presets={presets}
              customAllowed={settings.expenseCustomAllowed}
            />
          </div>
        </details>
      ) : null}
    </PageShell>
  );
}
