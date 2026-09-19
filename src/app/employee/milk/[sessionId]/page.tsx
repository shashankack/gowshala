import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { PageHeader, PageShell, Panel } from "@/components/layout/page-shell";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { MilkCowBoard } from "@/features/milk/forms";
import { completeMilkSessionAction } from "@/features/milk/actions";
import { logoutAction } from "@/features/auth/actions";
import { LocaleSwitcher } from "@/i18n/locale-switcher";
import { getTranslator } from "@/i18n/server";
import { requirePermission } from "@/server/permissions/check";
import { listSessionCowBoard } from "@/server/milk/service";

function shiftLabel(t: (key: string) => string, shift: string) {
  const key = `milk.shift.${shift}`;
  const label = t(key);
  return label === key ? shift : label;
}

export default async function EmployeeMilkSessionPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  try {
    await requirePermission("milk.create");
  } catch {
    redirect("/login");
  }

  const { sessionId } = await params;
  const t = await getTranslator();

  let board;
  try {
    board = await listSessionCowBoard(sessionId);
  } catch {
    notFound();
  }

  const sessionOpen = board.session.status === "OPEN";

  return (
    <PageShell width="narrow">
      <PageHeader
        eyebrow={t("employee.milk.eyebrow")}
        title={shiftLabel(t, board.session.shift)}
        description={board.session.farmDate}
        actions={
          <div className="flex items-center gap-2">
            <LocaleSwitcher size="sm" />
            <ThemeToggle size="sm" className="border border-border/70" />
            <form action={logoutAction}>
              <Button type="submit" variant="outline" size="sm">
                {t("common.logOut")}
              </Button>
            </form>
          </div>
        }
      />

      <div className="flex flex-wrap gap-2">
        <Button asChild size="sm" variant="outline">
          <Link href="/employee/milk">{t("employee.milk.backToMilk")}</Link>
        </Button>
        {sessionOpen ? (
          <form action={completeMilkSessionAction}>
            <input type="hidden" name="sessionId" value={sessionId} />
            <input type="hidden" name="returnTo" value="/employee/milk" />
            <Button type="submit" size="sm" variant="secondary">
              {t("admin.milk.completeSession")}
            </Button>
          </form>
        ) : null}
      </div>

      <Panel className="animate-rise-delay-1">
        <MilkCowBoard
          sessionId={sessionId}
          sessionOpen={sessionOpen}
          recorded={board.recorded}
          pending={board.pending}
          totalLitres={board.totalLitres}
          board={board.board}
        />
      </Panel>
    </PageShell>
  );
}
