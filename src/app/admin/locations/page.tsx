import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader, PageShell, Panel } from "@/components/layout/page-shell";
import { toggleLocationAction } from "@/app/admin/locations/actions";
import { CreateLocationForm } from "@/features/cows/location-forms";
import { requirePermission } from "@/server/permissions/check";
import { listLocations } from "@/server/locations/service";

export default async function LocationsPage() {
  try {
    await requirePermission("settings.manage");
  } catch {
    redirect("/login");
  }

  const locations = await listLocations();

  return (
    <PageShell>
      <PageHeader eyebrow="Admin" title="Locations" description="Where farm work happens." />

      <Panel className="animate-rise-delay-1">
        <h2 className="mb-4 font-display text-lg font-semibold">Add location</h2>
        <CreateLocationForm />
      </Panel>

      <Panel className="animate-rise-delay-2 !p-0 overflow-hidden">
        <div className="border-b border-border/60 px-4 py-3 sm:px-6">
          <h2 className="font-display text-lg font-semibold">All locations ({locations.length})</h2>
        </div>
        {locations.length === 0 ? (
          <div className="px-4 py-6 sm:px-6">
            <EmptyState
              title="No sheds yet"
              hint="Add one above — e.g. Main cow shed — so you can place cows later."
            />
          </div>
        ) : (
          <ul className="divide-y divide-border/50">
            {locations.map((loc) => (
              <li key={loc.id} className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
                <div>
                  <p className="font-medium text-foreground">{loc.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {[loc.code, loc.isActive ? "Active" : "Inactive"].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <form action={toggleLocationAction}>
                  <input type="hidden" name="id" value={loc.id} />
                  <input type="hidden" name="isActive" value={String(loc.isActive)} />
                  <Button type="submit" size="sm" variant="outline">
                    {loc.isActive ? "Deactivate" : "Activate"}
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
