import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader, PageShell, Panel } from "@/components/layout/page-shell";
import { archiveCowAction } from "@/features/cows/actions";
import { ChangeTagForm, CreateCowForm, CreateGroupForm } from "@/features/cows/forms";
import { getTranslator } from "@/i18n/server";
import type { Translator } from "@/i18n/get-dictionary";
import { requirePermissionMe } from "@/lib/api/auth";
import { apiData } from "@/lib/api/data";

export const dynamic = "force-dynamic";

type CowRow = {
  id: string;
  internalCode: string;
  name: string;
  currentTagNumber: string | null;
  breed: string | null;
  locationName: string | null;
  status: string;
};
type LocationRow = { id: string; name: string; code: string | null; isActive: boolean };
type GroupRow = { id: string; name: string; code: string | null; isActive: boolean };

function statusLabel(t: Translator, status: string) {
  const key = `status.${status}`;
  const label = t(key);
  return label === key ? status : label;
}

export default async function CowsPage() {
  await requirePermissionMe("cow.read");

  const t = await getTranslator();

  const [cowList, locations, groups] = await Promise.all([
    apiData<CowRow[]>("/api/v1/cows", { view: "list" }),
    apiData<LocationRow[]>("/api/v1/locations"),
    apiData<GroupRow[]>("/api/v1/cows", { view: "groups" }),
  ]);

  const activeLocations = locations.filter((l) => l.isActive);
  const activeGroups = groups.filter((g) => g.isActive);

  return (
    <PageShell width="wide">
      <PageHeader
        eyebrow={t("admin.cows.eyebrow")}
        title={t("admin.cows.title")}
        description={t("admin.cows.description")}
      />

      <div className="grid gap-6 lg:grid-cols-2 animate-rise-delay-1">
        <Panel>
          <h2 className="mb-4 font-display text-lg font-semibold">{t("admin.cows.addCowHeading")}</h2>
          <CreateCowForm locations={activeLocations} groups={activeGroups} />
        </Panel>
        <Panel>
          <h2 className="mb-4 font-display text-lg font-semibold">{t("admin.cows.addGroupHeading")}</h2>
          <CreateGroupForm />
          {groups.length === 0 ? (
            <EmptyState
              className="mt-4"
              title={t("admin.cows.emptyGroupsTitle")}
              hint={t("admin.cows.emptyGroupsHint")}
            />
          ) : (
            <ul className="mt-4 space-y-1.5 text-sm text-muted-foreground">
              {groups.map((g) => (
                <li key={g.id} className="rounded-lg border border-border/50 bg-secondary/30 px-3 py-2">
                  {g.name}
                  {g.code ? ` (${g.code})` : ""}
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <section className="space-y-3 animate-rise-delay-2">
        <h2 className="font-display text-lg font-semibold">
          {t("admin.cows.herdHeading", { count: cowList.length })}
        </h2>
        {cowList.length === 0 ? (
          <EmptyState title={t("admin.cows.emptyHerdTitle")} hint={t("admin.cows.emptyHerdHint")} />
        ) : (
          <ul className="space-y-4">
            {cowList.map((cow) => (
              <li key={cow.id}>
                <Panel className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-display text-lg font-semibold">
                        {cow.internalCode} · {cow.name}
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {t("admin.cows.cowMeta", {
                          tag: cow.currentTagNumber ?? t("common.notAvailable"),
                          breed: cow.breed ?? t("admin.cows.breedUnknown"),
                          location: cow.locationName ?? t("admin.cows.noLocation"),
                          status: statusLabel(t, cow.status),
                        })}
                      </p>
                    </div>
                    {cow.status === "ACTIVE" ? (
                      <form action={archiveCowAction}>
                        <input type="hidden" name="id" value={cow.id} />
                        <Button type="submit" size="sm" variant="outline">
                          {t("common.archive")}
                        </Button>
                      </form>
                    ) : null}
                  </div>
                  {cow.status === "ACTIVE" ? (
                    <ChangeTagForm cowId={cow.id} currentTag={cow.currentTagNumber} />
                  ) : null}
                </Panel>
              </li>
            ))}
          </ul>
        )}
      </section>
    </PageShell>
  );
}
