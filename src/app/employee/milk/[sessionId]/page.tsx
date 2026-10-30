import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { PageHeader, Panel } from "@/components/layout/page-shell";
import { BackBar, WorkerMain } from "@/components/worker/shell";
import { MilkCowBoard } from "@/features/milk/forms";
import { completeMilkSessionAction } from "@/features/milk/actions";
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
    <>
      <BackBar title={shiftLabel(t, board.session.shift)} href="/employee/milk" />
      <WorkerMain>
      <PageHeader
        title={shiftLabel(t, board.session.shift)}
        description={board.session.farmDate}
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
      </WorkerMain>
    </>
  );
}
