import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader, PageShell, Panel } from "@/components/layout/page-shell";
import { archiveCowAction } from "@/features/cows/actions";
import { ChangeTagForm, CreateCowForm, CreateGroupForm } from "@/features/cows/forms";
import { requirePermission } from "@/server/permissions/check";
import { listCowGroups, listCows } from "@/server/cows/service";
import { listLocations } from "@/server/locations/service";

export default async function CowsPage() {
  try {
    await requirePermission("cow.read");
  } catch {
    redirect("/login");
  }

  const [cowList, locations, groups] = await Promise.all([
    listCows(),
    listLocations(),
    listCowGroups(),
  ]);

  const activeLocations = locations.filter((l) => l.isActive);
  const activeGroups = groups.filter((g) => g.isActive);

  return (
    <PageShell width="wide">
      <PageHeader eyebrow="Admin" title="Cows" description="Herd profiles, tags, and groups." />

      <div className="grid gap-6 lg:grid-cols-2 animate-rise-delay-1">
        <Panel>
          <h2 className="mb-4 font-display text-lg font-semibold">Add cow</h2>
          <CreateCowForm locations={activeLocations} groups={activeGroups} />
        </Panel>
        <Panel>
          <h2 className="mb-4 font-display text-lg font-semibold">Add group</h2>
          <CreateGroupForm />
          {groups.length === 0 ? (
            <EmptyState
              className="mt-4"
              title="No groups yet"
              hint="Optional — use groups like Lactating or Dry to batch cows later."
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
        <h2 className="font-display text-lg font-semibold">Herd ({cowList.length})</h2>
        {cowList.length === 0 ? (
          <EmptyState
            title="Herd is empty"
            hint="Add a cow above — farm ID and name are enough to start."
          />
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
                        Tag{" "}
                        <span className="text-primary">{cow.currentTagNumber ?? "—"}</span> ·{" "}
                        {cow.breed ?? "Breed n/a"} · {cow.locationName ?? "No location"} · {cow.status}
                      </p>
                    </div>
                    {cow.status === "ACTIVE" ? (
                      <form action={archiveCowAction}>
                        <input type="hidden" name="id" value={cow.id} />
                        <Button type="submit" size="sm" variant="outline">
                          Archive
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
