import { redirect } from "next/navigation";

import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader, Panel } from "@/components/layout/page-shell";
import { BackBar, WorkerMain } from "@/components/worker/shell";
import { FinanceSubmitButtons } from "@/features/finance/forms";
import { farmDateKey } from "@/lib/formatting/farm-time";
import { getTranslator } from "@/i18n/server";
import { requirePermission } from "@/server/permissions/check";
import {
  ensureFinanceLookups,
  getExpenseSettings,
  listExpenseCategories,
  listExpensePresets,
  listExpensesForUser,
  listRequestTypes,
  listRequestsForUser,
} from "@/server/finance/service";

function statusLabel(t: (key: string) => string, status: string) {
  const key = `finance.status.${status}`;
  const label = t(key);
  return label === key ? status : label;
}

export default async function EmployeeFinancePage() {
  let user;
  try {
    user = await requirePermission("expense.create");
  } catch {
    try {
      user = await requirePermission("request.create");
    } catch {
      redirect("/login");
    }
  }

  const t = await getTranslator();
  await ensureFinanceLookups();
  const [categories, types, presets, settings, myExpenses, myRequests] = await Promise.all([
    listExpenseCategories(),
    listRequestTypes(),
    listExpensePresets(),
    getExpenseSettings(),
    listExpensesForUser(user.id),
    listRequestsForUser(user.id),
  ]);

  return (
    <>
      <BackBar title={t("nav.finance")} href="/employee/settings" />
      <WorkerMain>
      <PageHeader
        eyebrow={t("employee.finance.eyebrow")}
        title={t("employee.finance.title")}
        description={t("employee.finance.description", { displayName: user.displayName })}
      />

      <Panel className="animate-rise-delay-1">
        <FinanceSubmitButtons
          categories={categories}
          types={types}
          presets={presets}
          defaultDate={farmDateKey()}
          customAllowed={settings.expenseCustomAllowed}
        />
        {!settings.expenseCustomAllowed ? (
          <p className="mt-3 text-xs text-muted-foreground">{t("employee.finance.presetOnlyHint")}</p>
        ) : null}
      </Panel>

      <Panel className="!p-0 overflow-hidden animate-rise-delay-1">
        <div className="border-b border-border/60 px-4 py-3">
          <h2 className="font-display text-lg font-semibold">
            {t("employee.finance.myExpensesHeading", { count: myExpenses.length })}
          </h2>
        </div>
        {myExpenses.length === 0 ? (
          <div className="px-4 py-6">
            <EmptyState
              title={t("employee.finance.emptyExpensesTitle")}
              hint={t("employee.finance.emptyExpensesHint")}
            />
          </div>
        ) : (
          <ul className="divide-y divide-border/50">
            {myExpenses.map((item) => (
              <li key={item.id} className="px-4 py-3.5">
                <p className="font-medium">
                  ₹{item.amount.toFixed(2)} · {item.categoryName} · {statusLabel(t, item.status)}
                </p>
                <p className="text-sm text-muted-foreground">
                  {item.expenseDate} · {item.description}
                </p>
                {item.decisionNote ? (
                  <p className="mt-1 text-xs text-muted-foreground">{item.decisionNote}</p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel className="!p-0 overflow-hidden">
        <div className="border-b border-border/60 px-4 py-3">
          <h2 className="font-display text-lg font-semibold">
            {t("employee.finance.myRequestsHeading", { count: myRequests.length })}
          </h2>
        </div>
        {myRequests.length === 0 ? (
          <div className="px-4 py-6">
            <EmptyState
              title={t("employee.finance.emptyRequestsTitle")}
              hint={t("employee.finance.emptyRequestsHint")}
            />
          </div>
        ) : (
          <ul className="divide-y divide-border/50">
            {myRequests.map((item) => (
              <li key={item.id} className="px-4 py-3.5">
                <p className="font-medium">
                  {item.title} · {item.typeName} · {statusLabel(t, item.status)}
                </p>
                <p className="text-sm text-muted-foreground">
                  {t(`finance.priority.${item.priority}`)}
                  {item.amount != null ? ` · ₹${item.amount.toFixed(2)}` : ""} · {item.description}
                </p>
                {item.decisionNote ? (
                  <p className="mt-1 text-xs text-muted-foreground">{item.decisionNote}</p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Panel>
      </WorkerMain>
    </>
  );
}
