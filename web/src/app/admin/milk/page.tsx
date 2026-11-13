import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { StatusAlert } from "@/components/ui/status-alert";
import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader, PageShell, Panel } from "@/components/layout/page-shell";
import { DayCalendar } from "@/components/admin/day-calendar";
import { ColumnChart } from "@/components/admin/charts";
import { MilkStartSessionButton } from "@/features/milk/start-session-button";
import { readFarmDate, toFarmParts } from "@/lib/formatting/farm-time";
import { suggestMilkShift } from "@/lib/constants/milk";
import { getTranslator } from "@/i18n/server";
import { afterGate, requirePermissionMe } from "@/lib/api/auth";
import { apiGet } from "@/lib/api/client";
import { apiData } from "@/lib/api/data";

export const dynamic = "force-dynamic";

type MilkSessionRow = {
  id: string;
  shift: string;
  status: string;
  entryCount: number;
  totalLitres: number;
  createdByName: string;
};
type DaySummary = {
  morning?: { totalLitres: number } | null;
  evening?: { totalLitres: number } | null;
  dailyTotal: number;
  sessions: MilkSessionRow[];
};
type TrendDay = { dateKey: string; totalLitres: number };

function shiftLabel(t: (key: string) => string, shift: string) {
  const key = `milk.shift.${shift}`;
  const label = t(key);
  return label === key ? shift : label;
}

function statusLabel(t: (key: string) => string, status: string) {
  const key = `milk.status.${status}`;
  const label = t(key);
  return label === key ? status : label;
}

export default async function AdminMilkPage({
  searchParams,
}: {
  searchParams?: Promise<{ error?: string; date?: string }>;
}) {
  const paramsPromise = searchParams ? searchParams : Promise.resolve({});
  const early = await paramsPromise;
  const farmDate = readFarmDate(early.date);
  const milkPromise = afterGate(
    requirePermissionMe("milk.read"),
    Promise.all([
      apiGet<{ summary: DaySummary }>("/api/v1/milk", { view: "day", date: farmDate }),
      apiData<TrendDay[]>("/api/v1/milk", { view: "trend", days: "30" }),
    ]),
  );
  const t = await getTranslator();
  const params = early;
  const [day, trend] = await milkPromise;
  const summary = day.summary;
  const defaultShift = suggestMilkShift(toFarmParts().hour);
  const errorKey = params.error?.startsWith("errors.") ? params.error : null;

  return (
    <PageShell width="wide">
      <PageHeader
        eyebrow={t("admin.milk.eyebrow")}
        title={t("admin.milk.title")}
        description={t("admin.milk.description", { farmDate })}
        actions={<MilkStartSessionButton defaultShift={defaultShift} returnTo="/admin/milk" />}
      />

      <DayCalendar
        date={farmDate}
        marked={trend.filter((day) => day.totalLitres > 0).map((day) => day.dateKey)}
        preserve={{ error: params.error }}
      />

      {errorKey ? (
        <StatusAlert tone="error" className="animate-rise">
          {t(errorKey)}
        </StatusAlert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-3 animate-rise-delay-1">
        <Card className="gap-0 p-4 sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            {t("admin.milk.statMorning")}
          </p>
          <p className="mt-2 font-display text-3xl font-semibold tabular-nums">
            {(summary.morning?.totalLitres ?? 0).toFixed(1)} L
          </p>
        </Card>
        <Card className="gap-0 p-4 sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            {t("admin.milk.statEvening")}
          </p>
          <p className="mt-2 font-display text-3xl font-semibold tabular-nums">
            {(summary.evening?.totalLitres ?? 0).toFixed(1)} L
          </p>
        </Card>
        <Card className="gap-0 p-4 sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            {t("admin.milk.statDaily")}
          </p>
          <p className="mt-2 font-display text-3xl font-semibold tabular-nums text-primary">
            {summary.dailyTotal.toFixed(1)} L
          </p>
        </Card>
      </div>

      <Panel className="animate-rise-delay-1">
        <h2 className="font-display text-lg font-semibold">{t("admin.reports.milkTrend30")}</h2>
        <ColumnChart rows={trend} valueKey="totalLitres" format="litre" highlight={farmDate} />
      </Panel>

      <Panel className="!p-0 overflow-hidden animate-rise-delay-2">
        <div className="border-b border-border/60 px-4 py-3 sm:px-6">
          <h2 className="font-display text-lg font-semibold">
            {t("admin.milk.sessionsHeading", { count: summary.sessions.length })}
          </h2>
        </div>
        {summary.sessions.length === 0 ? (
          <div className="px-4 py-6 sm:px-6">
            <EmptyState
              title={t("admin.milk.emptySessionsTitle")}
              hint={t("admin.milk.emptySessionsHint")}
            />
          </div>
        ) : (
          <ul className="divide-y divide-border/50">
            {summary.sessions.map((session) => (
              <li
                key={session.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6"
              >
                <div>
                  <p className="font-medium">
                    {shiftLabel(t, session.shift)} · {statusLabel(t, session.status)}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {t("admin.milk.sessionMeta", {
                      entries: session.entryCount,
                      litres: session.totalLitres.toFixed(1),
                      by: session.createdByName,
                    })}
                  </p>
                </div>
                <Button asChild size="sm" variant="outline">
                  <Link href={`/admin/milk/${session.id}`}>{t("admin.milk.openSession")}</Link>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </PageShell>
  );
}
