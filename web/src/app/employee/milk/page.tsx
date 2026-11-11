import Link from "next/link";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader, Panel } from "@/components/layout/page-shell";
import { WorkerBackBar, WorkerMain } from "@/components/worker/shell";
import { MilkStartSessionButton } from "@/features/milk/start-session-button";
import { farmDateKey, toFarmParts } from "@/lib/formatting/farm-time";
import { suggestMilkShift } from "@/lib/constants/milk";
import { getTranslator } from "@/i18n/server";
import { requirePermissionMe } from "@/lib/api/auth";
import { apiGet } from "@/lib/api/client";
import { apiData } from "@/lib/api/data";

export const dynamic = "force-dynamic";

type OpenSession = { id: string; shift: string; farmDate: string };

function shiftLabel(t: (key: string) => string, shift: string) {
  const key = `milk.shift.${shift}`;
  const label = t(key);
  return label === key ? shift : label;
}

export default async function EmployeeMilkPage() {
  const me = await requirePermissionMe("milk.create");

  const t = await getTranslator();
  const farmDate = farmDateKey();
  const [openSessions, day] = await Promise.all([
    apiData<OpenSession[]>("/api/v1/milk", { view: "open" }),
    apiGet<{ summary: { dailyTotal: number } }>("/api/v1/milk", { view: "day", date: farmDate }),
  ]);
  const summary = day.summary;
  const defaultShift = suggestMilkShift(toFarmParts().hour);

  return (
    <>
      <WorkerBackBar title={t("nav.milk")} href="/employee/settings" />
      <WorkerMain>
      <PageHeader
        eyebrow={t("employee.milk.eyebrow")}
        title={t("employee.milk.title")}
        description={t("employee.milk.description", {
          displayName: me.user.displayName,
          farmDate,
        })}
        actions={<MilkStartSessionButton defaultShift={defaultShift} returnTo="/employee/milk" />}
      />

      <Panel className="animate-rise-delay-1">
        <p className="text-[0.7rem] font-bold uppercase tracking-[0.14em] text-muted-foreground">
          {t("employee.milk.todayTotal")}
        </p>
        <p className="mt-2 font-display text-3xl font-semibold tabular-nums">
          {summary.dailyTotal.toFixed(1)} L
        </p>
      </Panel>

      <Panel className="!p-0 overflow-hidden animate-rise-delay-1">
        <div className="border-b border-border/60 px-4 py-3">
          <h2 className="font-display text-lg font-semibold">
            {t("employee.milk.openSessionsHeading", { count: openSessions.length })}
          </h2>
        </div>
        {openSessions.length === 0 ? (
          <div className="px-4 py-6">
            <EmptyState
              title={t("employee.milk.emptyOpenTitle")}
              hint={t("employee.milk.emptyOpenHint")}
            />
          </div>
        ) : (
          <ul className="divide-y divide-border/50">
            {openSessions.map((session) => (
              <li
                key={session.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
              >
                <div>
                  <p className="font-medium">{shiftLabel(t, session.shift)}</p>
                  <p className="text-sm text-muted-foreground">{session.farmDate}</p>
                </div>
                <Button asChild size="sm">
                  <Link href={`/employee/milk/${session.id}`}>{t("employee.milk.enterMilk")}</Link>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      </WorkerMain>
    </>
  );
}
