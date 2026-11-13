import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader, PageShell, Panel } from "@/components/layout/page-shell";
import { toggleLocationAction } from "@/app/admin/locations/actions";
import { CreateLocationForm } from "@/features/cows/location-forms";
import { getTranslator } from "@/i18n/server";
import { afterGate, requirePermissionMe } from "@/lib/api/auth";
import { apiData } from "@/lib/api/data";

export const dynamic = "force-dynamic";

type LocationRow = { id: string; name: string; code: string | null; isActive: boolean };

export default async function LocationsPage() {
  const locationsPromise = afterGate(
    requirePermissionMe("settings.manage"),
    apiData<LocationRow[]>("/api/v1/locations"),
  );
  const t = await getTranslator();
  const locations = await locationsPromise;

  return (
    <PageShell>
      <PageHeader
        eyebrow={t("admin.locations.eyebrow")}
        title={t("admin.locations.title")}
        description={t("admin.locations.description")}
      />

      <Panel className="animate-rise-delay-1">
        <h2 className="mb-4 font-display text-lg font-semibold">{t("admin.locations.addLocationHeading")}</h2>
        <CreateLocationForm />
      </Panel>

      <Panel className="animate-rise-delay-2 !p-0 overflow-hidden">
        <div className="border-b border-border/60 px-4 py-3 sm:px-6">
          <h2 className="font-display text-lg font-semibold">
            {t("admin.locations.listHeading", { count: locations.length })}
          </h2>
        </div>
        {locations.length === 0 ? (
          <div className="px-4 py-6 sm:px-6">
            <EmptyState title={t("admin.locations.emptyTitle")} hint={t("admin.locations.emptyHint")} />
          </div>
        ) : (
          <ul className="divide-y divide-border/50">
            {locations.map((loc) => (
              <li key={loc.id} className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
                <div>
                  <p className="font-medium text-foreground">{loc.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {[loc.code, loc.isActive ? t("common.active") : t("common.inactive")]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <form action={toggleLocationAction}>
                  <input type="hidden" name="id" value={loc.id} />
                  <input type="hidden" name="isActive" value={String(loc.isActive)} />
                  <Button type="submit" size="sm" variant="outline">
                    {loc.isActive ? t("common.deactivate") : t("common.activate")}
                  </Button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </PageShell>
  );
}
