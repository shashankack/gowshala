"use client";

import Link from "next/link";
import { useState } from "react";

import { problemImage, shortDate } from "@/features/worker/format";
import { resolveProblemAction } from "@/features/worker/actions";
import { useT } from "@/i18n/locale-provider";
import type { ProblemRow } from "@/server/worker/service";

export function OwnerProblems({ problems }: { problems: ProblemRow[] }) {
  const t = useT();
  const [tab, setTab] = useState<"open" | "resolved">("open");
  const open = problems.filter((problem) => problem.status === "OPEN");
  const resolved = problems.filter((problem) => problem.status !== "OPEN");
  const visible = tab === "open" ? open : resolved;

  return (
    <div className="space-y-4">
      <h1 className="font-display text-4xl font-semibold text-[#214b3a]">{t("owner.problems.title")}</h1>
      <p className="text-sm text-[#5c675c]">
        {open.length} {t("owner.problems.openProblems")}
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab("open")}
          className={tab === "open" ? "rounded-full bg-[#214b3a] px-4 py-2 text-sm font-semibold text-[#fffdf7]" : "rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#214b3a]"}
        >
          {t("owner.problem.open")} {open.length}
        </button>
        <button
          type="button"
          onClick={() => setTab("resolved")}
          className={tab === "resolved" ? "rounded-full bg-[#214b3a] px-4 py-2 text-sm font-semibold text-[#fffdf7]" : "rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#214b3a]"}
        >
          {t("owner.problems.resolved")} {resolved.length}
        </button>
      </div>
      {visible.length === 0 ? (
        <p className="rounded-2xl bg-[#fffdf7] px-4 py-6 text-sm text-[#5c675c]">{t("owner.problems.none")}</p>
      ) : (
        <ul className="space-y-2">
          {visible.map((problem) => (
            <li key={problem.id}>
              <Link href={`/admin/problems/${problem.id}`} className="flex items-center gap-3 rounded-[1.3rem] bg-[#fffdf7] p-3 shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={problemImage(problem.type)} alt="" className="size-14 shrink-0 rounded-xl object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#214b3a]">{t(`worker.ptype.${problem.type}`)}</span>
                    <span className="text-xs text-[#7c8775]">{shortDate(problem.createdAt)}</span>
                  </span>
                  <span className="mt-1 block text-sm text-[#5c675c]">
                    {problem.reporterName}
                    {problem.locationText ? ` · ${problem.locationText}` : ""}
                    {problem.cowName ? ` · ${problem.cowName}` : ""}
                  </span>
                  {problem.note ? <span className="mt-1 block text-sm text-[#3d4a40]">{problem.note}</span> : null}
                </span>
              </Link>
              {problem.status === "OPEN" ? (
                <form action={resolveProblemAction} className="mt-2">
                  <input type="hidden" name="problemId" value={problem.id} />
                  <input type="hidden" name="returnTo" value="/admin/problems" />
                  <button type="submit" className="rounded-full bg-[#f3eee4] px-3 py-1.5 text-xs font-semibold text-[#214b3a]">
                    {t("worker.problem.markResolved")}
                  </button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
