import type { ComponentProps } from "react";
import { redirect } from "next/navigation";

import { Card } from "@/components/ui/card";
import { StatusAlert } from "@/components/ui/status-alert";
import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader, PageShell, Panel } from "@/components/layout/page-shell";
import { DecisionButtons, AdminExpenseSetup } from "@/features/finance/forms";
import { getTranslator } from "@/i18n/server";
import { hasPermission, requireMe } from "@/lib/api/auth";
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
};

function statusLabel(t: (key: string) => string, status: string) {
  const key = `finance.status.${status}`;
  const label = t(key);
  return label === key ? status : label;
}

export default async function AdminFinancePage({
  searchParams,
}: {
  searchParams?: Promise<{ error?: string }>;
}) {
  const me = await requireMe();
  if (!hasPermission(me, "expense.read") && !hasPermission(me, "request.read")) {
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

  const { summary, pendingExpenses, pendingRequests, recent, categories, presets, settings } =
    await apiGet<AdminFinanceResponse>("/api/v1/finance", { view: "admin" });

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

      <Panel className="!p-0 overflow-hidden animate-rise-delay-1">
        <div className="border-b border-border/60 px-4 py-3 sm:px-6">
          <h2 className="font-display text-lg font-semibold">
            {t("admin.finance.pendingExpensesHeading", { count: pendingExpenses.length })}
          </h2>
        </div>
        {pendingExpenses.length === 0 ? (
          <div className="px-4 py-6 sm:px-6">
            <EmptyState
              title={t("admin.finance.emptyPendingExpensesTitle")}
              hint={t("admin.finance.emptyPendingExpensesHint")}
            />
          </div>
        ) : (
          <ul className="divide-y divide-border/50">
            {pendingExpenses.map((item) => (
              <li key={item.id} className="space-y-3 px-4 py-3.5 sm:px-6">
                <div>
                  <p className="font-medium">
                    ₹{item.amount.toFixed(2)} · {item.categoryName}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {item.submitterName} · {item.expenseDate} · {item.description}
                  </p>
                </div>
                {canApproveExpense || canRejectExpense ? (
                  <DecisionButtons kind="expense" id={item.id} />
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel className="!p-0 overflow-hidden">
        <div className="border-b border-border/60 px-4 py-3 sm:px-6">
          <h2 className="font-display text-lg font-semibold">
            {t("admin.finance.pendingRequestsHeading", { count: pendingRequests.length })}
          </h2>
        </div>
        {pendingRequests.length === 0 ? (
          <div className="px-4 py-6 sm:px-6">
            <EmptyState
              title={t("admin.finance.emptyPendingRequestsTitle")}
              hint={t("admin.finance.emptyPendingRequestsHint")}
            />
          </div>
        ) : (
          <ul className="divide-y divide-border/50">
            {pendingRequests.map((item) => (
              <li key={item.id} className="space-y-3 px-4 py-3.5 sm:px-6">
                <div>
                  <p className="font-medium">
                    {item.title} · {item.typeName}
                    {item.amount != null ? ` · ₹${item.amount.toFixed(2)}` : ""}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {item.submitterName} · {t(`finance.priority.${item.priority}`)} · {item.description}
                  </p>
                </div>
                {canApproveRequest || canRejectRequest ? (
                  <DecisionButtons kind="request" id={item.id} />
                ) : null}
              </li>
            ))}
          </ul>
        )}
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
            {recent.expenses.slice(0, 8).map((item) => (
              <li key={`e-${item.id}`} className="px-4 py-3 sm:px-6">
                <p className="font-medium">
                  {t("finance.kindExpense")} · ₹{item.amount.toFixed(2)} · {statusLabel(t, item.status)}
                </p>
                <p className="text-sm text-muted-foreground">
                  {item.submitterName} · {item.categoryName} · {item.description}
                </p>
              </li>
            ))}
            {recent.requests.slice(0, 8).map((item) => (
              <li key={`r-${item.id}`} className="px-4 py-3 sm:px-6">
                <p className="font-medium">
                  {t("finance.kindRequest")} · {item.title} · {statusLabel(t, item.status)}
                </p>
                <p className="text-sm text-muted-foreground">
                  {item.submitterName} · {item.typeName}
                  {item.amount != null ? ` · ₹${item.amount.toFixed(2)}` : ""}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {canManageSetup ? (
        <Panel className="animate-rise-delay-1">
          <AdminExpenseSetup
            categories={categories}
            presets={presets}
            customAllowed={settings.expenseCustomAllowed}
          />
        </Panel>
      ) : null}
    </PageShell>
  );
}
