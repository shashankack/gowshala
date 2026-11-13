import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader, PageShell, Panel } from "@/components/layout/page-shell";
import { getTranslator } from "@/i18n/server";
import { afterGate, requirePermissionMe } from "@/lib/api/auth";
import { apiData } from "@/lib/api/data";

export const dynamic = "force-dynamic";

type AuditLog = {
  id: string;
  event: string;
  createdAt: string;
  actorName: string | null;
  entityType: string;
  entityId: string;
};

function formatTime(iso: string) {
  return new Date(iso).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function eventLabel(t: (key: string) => string, event: string) {
  const key = `audit.events.${event}`;
  const label = t(key);
  return label === key ? event : label;
}

export default async function AdminAuditPage() {
  const logsPromise = afterGate(
    requirePermissionMe("audit.read"),
    apiData<AuditLog[]>("/api/v1/audit", { limit: "150" }),
  );
  const t = await getTranslator();
  const logs = await logsPromise;

  return (
    <PageShell>
      <PageHeader
        eyebrow={t("admin.audit.eyebrow")}
        title={t("admin.audit.title")}
        description={t("admin.audit.description")}
      />

      <Panel className="!p-0 overflow-hidden animate-rise-delay-1">
        {logs.length === 0 ? (
          <EmptyState
            className="m-4"
            title={t("admin.audit.emptyTitle")}
            hint={t("admin.audit.emptyHint")}
          />
        ) : (
          <ul className="divide-y divide-border/70">
            {logs.map((row) => (
              <li key={row.id} className="flex flex-col gap-1 px-4 py-3 sm:px-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-semibold tracking-tight">{eventLabel(t, row.event)}</p>
                  <p className="text-xs font-medium text-muted-foreground">
                    {formatTime(row.createdAt)}
                  </p>
                </div>
                <p className="text-sm text-muted-foreground">
                  {row.actorName ?? t("admin.audit.systemActor")} · {row.entityType} ·{" "}
                  <span className="font-mono text-xs">{row.entityId.slice(0, 8)}</span>
                </p>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </PageShell>
  );
}
