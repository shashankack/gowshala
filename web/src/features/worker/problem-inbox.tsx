import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { resolveProblemAction } from "@/features/worker/actions";
import { shortDate } from "@/features/worker/format";
import type { Translator } from "@/i18n/get-dictionary";
import type { ProblemRow } from "@/types/domain";

export function ProblemInbox({
  problems,
  returnTo,
  t,
}: {
  problems: ProblemRow[];
  returnTo: string;
  t: Translator;
}) {
  const open = problems.filter((problem) => problem.status === "OPEN");

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        {open.length} {t("worker.problem.openCount")}
      </p>
      {problems.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("worker.problem.none")}</p>
      ) : (
        <ul className="space-y-2">
          {problems.map((problem) => (
            <li key={problem.id}>
              <Card className="gap-0 p-4 shadow-none">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">{t(`worker.ptype.${problem.type}`)}</p>
                <p className="text-xs text-muted-foreground">
                  {shortDate(problem.createdAt)} · {problem.reporterName}
                </p>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {problem.status === "OPEN" ? t("worker.cow.pending") : t("worker.problem.resolved")}
                {problem.locationText ? ` · ${problem.locationText}` : ""}
                {problem.cowName ? ` · ${problem.cowName}` : ""}
              </p>
              {problem.note ? <p className="mt-2 text-sm">{problem.note}</p> : null}
              {problem.status === "OPEN" ? (
                <form action={resolveProblemAction} className="mt-3">
                  <input type="hidden" name="problemId" value={problem.id} />
                  <input type="hidden" name="returnTo" value={returnTo} />
                  <Button type="submit" size="sm" className="rounded-full">
                    {t("worker.problem.markResolved")}
                  </Button>
                </form>
              ) : null}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
