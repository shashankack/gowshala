import Link from "next/link";
import type { ComponentProps } from "react";
import { notFound } from "next/navigation";

import { Button } from "@/components/ui/button";
import { PageHeader, Panel } from "@/components/layout/page-shell";
import { WorkerBackBar, WorkerMain } from "@/components/worker/shell";
import { MilkCowBoard } from "@/features/milk/forms";
import { completeMilkSessionAction } from "@/features/milk/actions";
import { getTranslator } from "@/i18n/server";
import { requirePermissionMe } from "@/lib/api/auth";
import { apiGet } from "@/lib/api/client";

export const dynamic = "force-dynamic";

type SessionBoard = {
  session: { id: string; shift: string; status: string; farmDate: string };
  board: ComponentProps<typeof MilkCowBoard>["board"];
  recorded: number;
  pending: number;
  totalLitres: number;
};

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
  await requirePermissionMe("milk.create");

  const { sessionId } = await params;
  const t = await getTranslator();

  let board: SessionBoard;
  try {
    const res = await apiGet<{ board: SessionBoard }>("/api/v1/milk", {
      view: "session",
      id: sessionId,
    });
    board = res.board;
  } catch {
    notFound();
  }

  const sessionOpen = board.session.status === "OPEN";

  return (
    <>
      <WorkerBackBar title={shiftLabel(t, board.session.shift)} href="/employee/milk" />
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
