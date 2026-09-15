import Link from "next/link";
import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { PageHeader, PageShell, Panel } from "@/components/layout/page-shell";
import { listCows, listCowGroups } from "@/server/cows/service";
import { listEmployees } from "@/server/employees/service";
import { listLocations } from "@/server/locations/service";
import { requirePermission } from "@/server/permissions/check";
import { listTemplates } from "@/server/tasks/service";

export default async function AdminPage() {
  let user;
  try {
    user = await requirePermission("settings.manage");
  } catch {
    redirect("/login");
  }

  const [employees, locations, cows, groups, templates] = await Promise.all([
    listEmployees(),
    listLocations(),
    listCows(),
    listCowGroups(),
    listTemplates(),
  ]);

  return (
    <PageShell>
      <PageHeader
        eyebrow="Admin"
        title="Dashboard"
        description={`Signed in as ${user.displayName}`}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 animate-rise-delay-1">
        <Stat label="Employees" value={employees.length} href="/admin/employees" />
        <Stat label="Locations" value={locations.length} href="/admin/locations" />
        <Stat label="Cows" value={cows.length} href="/admin/cows" />
        <Stat label="Groups" value={groups.length} href="/admin/cows" />
        <Stat label="Templates" value={templates.length} href="/admin/tasks" />
      </div>

      <Panel className="animate-rise-delay-2">
        <Button asChild variant="secondary">
          <Link href="/api/health">Health check</Link>
        </Button>
      </Panel>
    </PageShell>
  );
}

function Stat({ label, value, href }: { label: string; value: number; href: string }) {
  return (
    <Link href={href} className="stat-tile glass-panel block rounded-2xl p-4 sm:p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">{label}</p>
      <p className="mt-3 font-display text-4xl font-semibold text-primary">{value}</p>
    </Link>
  );
}
