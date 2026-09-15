import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { PageHeader, PageShell, Panel } from "@/components/layout/page-shell";
import { logoutAction } from "@/features/auth/actions";
import { requireRole } from "@/server/permissions/check";

export default async function SupervisorPage() {
  let user;
  try {
    user = await requireRole("SUPERVISOR");
  } catch {
    try {
      user = await requireRole("ADMIN");
    } catch {
      redirect("/login");
    }
  }

  return (
    <PageShell>
      <PageHeader
        eyebrow="Supervisor"
        title="Operations"
        description={`Signed in as ${user.displayName}`}
        actions={
          <form action={logoutAction}>
            <Button type="submit" variant="outline" size="sm">
              Log out
            </Button>
          </form>
        }
      />
      <Panel className="animate-rise-delay-1">
        <p className="text-sm leading-relaxed text-muted-foreground">
          Team status and proof review land in later phases.
        </p>
      </Panel>
    </PageShell>
  );
}
