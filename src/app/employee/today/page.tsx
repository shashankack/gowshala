import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { PageHeader, PageShell, Panel } from "@/components/layout/page-shell";
import { logoutAction } from "@/features/auth/actions";
import { requirePermission } from "@/server/permissions/check";

export default async function EmployeeTodayPage() {
  let user;
  try {
    user = await requirePermission("task_instance.read");
  } catch {
    redirect("/login");
  }

  return (
    <PageShell width="narrow">
      <PageHeader
        eyebrow="Employee"
        title="Today"
        description={`Hello, ${user.displayName}`}
        actions={
          <form action={logoutAction}>
            <Button type="submit" variant="outline" size="sm">
              Log out
            </Button>
          </form>
        }
      />

      <Panel className="animate-rise-delay-1 space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-primary/80">Overdue</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          No tasks yet — task engine comes in a later phase.
        </p>
      </Panel>
    </PageShell>
  );
}
