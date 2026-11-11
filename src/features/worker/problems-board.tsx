"use client";

import { useMemo, useState } from "react";
import { IconPlus } from "@/components/icons";

import { SpeakButton } from "@/features/worker/speak-button";
import { reportProblemAction, resolveProblemAction } from "@/features/worker/actions";
import { problemImage, shortDate } from "@/features/worker/format";
import { useT } from "@/i18n/locale-provider";
import { PROBLEM_TYPES, type ProblemType } from "@/lib/constants/worker";
import type { HerdCow, ProblemRow } from "@/server/worker/service";

export function ProblemsBoard({
  problems,
  cows,
  userId,
  canResolveAny,
  saved,
  error,
}: {
  problems: ProblemRow[];
  cows: HerdCow[];
  userId: string;
  canResolveAny: boolean;
  saved?: boolean;
  error?: string | null;
}) {
  const t = useT();
  const [type, setType] = useState<ProblemType | null>(null);
  const open = problems.filter((problem) => problem.status === "OPEN");
  const mine = useMemo(() => problems.filter((problem) => problem.reporterId === userId), [problems, userId]);

  return (
    <div className="space-y-4">
      <h1 className="font-display text-4xl font-semibold text-[#214b3a]">{t("worker.problem.title")}</h1>
      {saved ? <p className="rounded-2xl bg-[#e7f0ea] px-4 py-3 text-sm font-semibold text-[#214b3a]">{t("worker.problem.sent")}</p> : null}
      {error ? <p className="rounded-2xl bg-[#fde8e4] px-4 py-3 text-sm text-[#8a2e1b]">{t(error)}</p> : null}
      <p className="text-sm text-[#5c675c]">
        {open.length} {t("worker.problem.openCount")}
      </p>
      <button
        type="button"
        onClick={() => setType(type ? null : "water")}
        className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#c44732] text-base font-semibold text-white"
      >
        <IconPlus className="size-5" /> {t("worker.problem.report")}
      </button>

      <section className="space-y-2">
        <h2 className="font-semibold text-[#214b3a]">{t("worker.problem.pick")}</h2>
        {PROBLEM_TYPES.map((kind) => {
          const selected = type === kind;
          return (
            <div key={kind} className="flex items-center gap-2 rounded-2xl bg-[#fffdf7] p-3">
              <button
                type="button"
                onClick={() => setType(selected ? null : kind)}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={problemImage(kind)} alt="" className="size-16 shrink-0 rounded-xl object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-[#214b3a]">{t(`worker.ptype.${kind}`)}</span>
                  <span className="block text-sm text-[#5c675c]">{t(`worker.ptypeDesc.${kind}`)}</span>
                </span>
              </button>
              <SpeakButton label={t("worker.task.listen")} text={`${t(`worker.ptype.${kind}`)}. ${t(`worker.ptypeDesc.${kind}`)}`} />
            </div>
          );
        })}
      </section>

      {type ? (
        <form action={reportProblemAction} className="space-y-3 rounded-[1.4rem] bg-[#fffdf7] p-4">
          <input type="hidden" name="type" value={type} />
          <h2 className="font-display text-2xl text-[#214b3a]">{t(`worker.ptype.${type}`)}</h2>
          <label className="block text-sm font-semibold" htmlFor="problem-where">
            {t("worker.problem.location")}
          </label>
          <input id="problem-where" name="location" placeholder={t("worker.problem.locationPlaceholder")} className="h-12 w-full rounded-2xl border border-[#214b3a]/10 px-3" />
          <label className="block text-sm font-semibold" htmlFor="problem-cow">
            {t("worker.problem.attachCow")}
          </label>
          <select id="problem-cow" name="cowId" className="h-12 w-full rounded-2xl border border-[#214b3a]/10 bg-white px-3" defaultValue="">
            <option value=""> </option>
            {cows.map((cow) => (
              <option key={cow.id} value={cow.id}>
                {cow.name} · {cow.tag ?? cow.internalCode}
              </option>
            ))}
          </select>
          <label className="block text-sm font-semibold" htmlFor="problem-note">
            {t("worker.problem.note")}
          </label>
          <textarea id="problem-note" name="note" rows={3} className="w-full rounded-2xl border border-[#214b3a]/10 px-3 py-2" placeholder={t("worker.problem.detailHint")} />
          <label className="block text-sm font-semibold">
            {t("worker.media.photo")}
            <input name="photo" type="file" accept="image/*" capture="environment" className="mt-1 block w-full text-sm" />
          </label>
          <button type="submit" className="h-12 w-full rounded-full bg-[#214b3a] font-semibold text-[#fffdf7]">
            {t("worker.problem.submit")}
          </button>
        </form>
      ) : null}

      <section className="space-y-2">
        <h2 className="font-semibold text-[#214b3a]">{t("worker.problem.mine")}</h2>
        {mine.length === 0 ? <p className="text-sm text-[#7c8775]">{t("worker.problem.none")}</p> : null}
        {mine.map((problem) => (
          <article key={problem.id} className="rounded-2xl bg-[#fffdf7] p-3">
            <div className="flex items-start gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={problemImage(problem.type)} alt="" className="size-14 shrink-0 rounded-xl object-cover" />
              <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <p className="font-semibold text-[#214b3a]">{t(`worker.ptype.${problem.type}`)}</p>
              <span className="text-xs text-[#7c8775]">{shortDate(problem.createdAt)}</span>
            </div>
            <p className="text-sm text-[#5c675c]">
              {problem.locationText}
              {problem.cowName ? ` · ${problem.cowName}` : ""}
            </p>
            {problem.note ? <p className="mt-1 text-sm">{problem.note}</p> : null}
            {problem.photoKey ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img alt="" src={`/api/media?key=${encodeURIComponent(problem.photoKey)}`} className="mt-2 h-28 w-full rounded-xl object-cover" />
            ) : null}
            <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-[#7c8775]">
              {problem.status === "OPEN" ? t("worker.cow.pending") : t("worker.problem.resolved")}
            </p>
            {problem.status === "OPEN" && (canResolveAny || problem.reporterId === userId) ? (
              <form action={resolveProblemAction} className="mt-2">
                <input type="hidden" name="problemId" value={problem.id} />
                <input type="hidden" name="returnTo" value="/employee/problems" />
                <button type="submit" className="rounded-full bg-[#f3eee4] px-3 py-1.5 text-xs font-semibold">
                  {t("worker.problem.markResolved")}
                </button>
              </form>
            ) : null}
              </div>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
