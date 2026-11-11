import Link from "next/link";
import type { ComponentProps } from "react";
import { notFound } from "next/navigation";

import { Button } from "@/components/ui/button";
import { StatusAlert } from "@/components/ui/status-alert";
import { PageHeader, PageShell, Panel } from "@/components/layout/page-shell";
import { MilkCowBoard } from "@/features/milk/forms";
import {
  completeMilkSessionAction,
  reopenMilkSessionAction,
} from "@/features/milk/actions";
import { getTranslator } from "@/i18n/server";
import { hasPermission, requirePermissionMe } from "@/lib/api/auth";
import { apiGet } from "@/lib/api/client";

export const dynamic = "force-dynamic";

type BoardProps = ComponentProps<typeof MilkCowBoard>;
type SessionBoard = {
  session: { id: string; shift: string; status: string; farmDate: string };
  board: BoardProps["board"];
  recorded: number;
  pending: number;
  totalLitres: number;
};

function shiftLabel(t: (key: string) => string, shift: string) {
  const key = `milk.shift.${shift}`;
  const label = t(key);
  return label === key ? shift : label;
}

export default async function AdminMilkSessionPage({
  params,
  searchParams,
}: {
  params: Promise<{ sessionId: string }>;
  searchParams?: Promise<{ error?: string }>;
}) {
  const me = await requirePermissionMe("milk.read");

  const { sessionId } = await params;
  const query = searchParams ? await searchParams : {};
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

  const canWrite = hasPermission(me, "milk.create");
  const canCorrect = hasPermission(me, "milk.correct");
  const sessionOpen = board.session.status === "OPEN";
  const errorKey = query.error?.startsWith("errors.") ? query.error : null;

  return (
    <PageShell width="narrow">
      <PageHeader
        eyebrow={t("admin.milk.eyebrow")}
        title={shiftLabel(t, board.session.shift)}
        description={t("admin.milk.sessionDetailDescription", {
          farmDate: board.session.farmDate,
          status: t(`milk.status.${board.session.status}`),
        })}
        actions={
          <Button asChild size="sm" variant="outline">
            <Link href="/admin/milk">{t("admin.milk.backToMilk")}</Link>
          </Button>
        }
      />

      {errorKey ? (
        <StatusAlert tone="error">{t(errorKey)}</StatusAlert>
      ) : null}

      {canWrite ? (
        <div className="flex flex-wrap gap-2">
          {sessionOpen ? (
            <form action={completeMilkSessionAction}>
              <input type="hidden" name="sessionId" value={sessionId} />
              <input type="hidden" name="returnTo" value="/admin/milk" />
              <Button type="submit" size="sm" variant="secondary">
                {t("admin.milk.completeSession")}
              </Button>
            </form>
          ) : canCorrect || canWrite ? (
            <form action={reopenMilkSessionAction}>
              <input type="hidden" name="sessionId" value={sessionId} />
              <input type="hidden" name="returnTo" value={`/admin/milk/${sessionId}`} />
              <Button type="submit" size="sm" variant="outline">
                {t("admin.milk.reopenSession")}
              </Button>
            </form>
          ) : null}
        </div>
      ) : null}

      <Panel className="animate-rise-delay-1">
        <MilkCowBoard
          sessionId={sessionId}
          sessionOpen={sessionOpen && canWrite}
          recorded={board.recorded}
          pending={board.pending}
          totalLitres={board.totalLitres}
          board={board.board}
        />
      </Panel>
    </PageShell>
  );
}
