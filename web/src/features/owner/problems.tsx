"use client";

import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { problemImage, shortDate } from "@/features/worker/format";
import { resolveProblemAction } from "@/features/worker/actions";
import { useT } from "@/i18n/locale-provider";
import type { ProblemRow } from "@/types/domain";

export function OwnerProblems({ problems }: { problems: ProblemRow[] }) {
  const t = useT();
  const [tab, setTab] = useState<"open" | "resolved">("open");
  const open = problems.filter((problem) => problem.status === "OPEN");
  const resolved = problems.filter((problem) => problem.status !== "OPEN");
  const visible = tab === "open" ? open : resolved;

  return (
    <div className="space-y-4">
      <h1 className="font-display text-4xl font-semibold text-primary">{t("owner.problems.title")}</h1>
      <p className="text-sm text-muted-foreground">
        {open.length} {t("owner.problems.openProblems")}
      </p>
      <div className="flex gap-2">
        <Button
          type="button"
          size="sm"
          variant={tab === "open" ? "default" : "outline"}
          className="rounded-full"
          onClick={() => setTab("open")}
        >
          {t("owner.problem.open")} {open.length}
        </Button>
        <Button
          type="button"
          size="sm"
          variant={tab === "resolved" ? "default" : "outline"}
          className="rounded-full"
          onClick={() => setTab("resolved")}
        >
          {t("owner.problems.resolved")} {resolved.length}
        </Button>
      </div>
      {visible.length === 0 ? (
        <Card className="py-0">
          <CardContent className="px-4 py-6 text-sm text-muted-foreground">{t("owner.problems.none")}</CardContent>
        </Card>
      ) : (
        <ul className="space-y-2">
          {visible.map((problem) => (
            <li key={problem.id}>
              <Link href={`/admin/problems/${problem.id}`} className="block">
                <Card className="flex-row items-center gap-3 rounded-[1.3rem] p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={problemImage(problem.type)} alt="" className="size-14 shrink-0 rounded-xl object-cover" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-primary">{t(`worker.ptype.${problem.type}`)}</span>
                      <span className="text-xs text-muted-foreground">{shortDate(problem.createdAt)}</span>
                    </span>
                    <span className="mt-1 block text-sm text-muted-foreground">
                      {problem.reporterName}
                      {problem.locationText ? ` · ${problem.locationText}` : ""}
                      {problem.cowName ? ` · ${problem.cowName}` : ""}
                    </span>
                    {problem.note ? <span className="mt-1 block text-sm text-foreground/80">{problem.note}</span> : null}
                  </span>
                </Card>
              </Link>
              {problem.status === "OPEN" ? (
                <form action={resolveProblemAction} className="mt-2">
                  <input type="hidden" name="problemId" value={problem.id} />
                  <input type="hidden" name="returnTo" value="/admin/problems" />
                  <Button type="submit" size="sm" variant="secondary" className="rounded-full">
                    {t("worker.problem.markResolved")}
                  </Button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
