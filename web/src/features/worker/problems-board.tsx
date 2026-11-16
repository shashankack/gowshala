"use client";

import { useMemo, useState } from "react";
import { IconPlus } from "@/components/icons";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { StatusAlert } from "@/components/ui/status-alert";
import { Textarea } from "@/components/ui/textarea";
import { SpeakButton } from "@/features/worker/speak-button";
import { reportProblemAction, resolveProblemAction } from "@/features/worker/actions";
import { problemImage, shortDate } from "@/features/worker/format";
import { useT } from "@/i18n/locale-provider";
import { PROBLEM_TYPES, type ProblemType } from "@/lib/constants/worker";
import type { HerdCow, ProblemRow } from "@/types/domain";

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
      <h1 className="font-display text-4xl font-semibold text-primary">{t("worker.problem.title")}</h1>
      {saved ? <StatusAlert tone="success">{t("worker.problem.sent")}</StatusAlert> : null}
      {error ? <StatusAlert tone="error">{t(error)}</StatusAlert> : null}
      <p className="text-sm text-muted-foreground">
        {open.length} {t("worker.problem.openCount")}
      </p>
      <Button
        type="button"
        variant="destructive"
        className="h-14 w-full rounded-2xl text-base"
        onClick={() => setType(type ? null : "water")}
      >
        <IconPlus className="size-5" /> {t("worker.problem.report")}
      </Button>

      <section className="space-y-2">
        <h2 className="font-semibold text-primary">{t("worker.problem.pick")}</h2>
        {PROBLEM_TYPES.map((kind) => {
          const selected = type === kind;
          return (
            <Card key={kind} className={`flex-row items-center gap-2 p-3 shadow-none ${selected ? "border-primary" : ""}`}>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setType(selected ? null : kind)}
                className="h-auto min-w-0 flex-1 justify-start gap-3 whitespace-normal p-0 text-left font-normal hover:bg-transparent"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={problemImage(kind)} alt="" className="size-16 shrink-0 rounded-xl object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-primary">{t(`worker.ptype.${kind}`)}</span>
                  <span className="block text-sm text-muted-foreground">{t(`worker.ptypeDesc.${kind}`)}</span>
                </span>
              </Button>
              <SpeakButton label={t("worker.task.listen")} text={`${t(`worker.ptype.${kind}`)}. ${t(`worker.ptypeDesc.${kind}`)}`} />
            </Card>
          );
        })}
      </section>

      {type ? (
        <Card className="rounded-[1.4rem] p-4 shadow-none">
        <form action={reportProblemAction} className="space-y-3">
          <input type="hidden" name="type" value={type} />
          <h2 className="font-display text-2xl text-primary">{t(`worker.ptype.${type}`)}</h2>
          <Label htmlFor="problem-where">{t("worker.problem.location")}</Label>
          <Input id="problem-where" name="location" placeholder={t("worker.problem.locationPlaceholder")} />
          <Label htmlFor="problem-cow">{t("worker.problem.attachCow")}</Label>
          <Select id="problem-cow" name="cowId" defaultValue="">
            <option value=""> </option>
            {cows.map((cow) => (
              <option key={cow.id} value={cow.id}>
                {cow.name} · {cow.tag ?? cow.internalCode}
              </option>
            ))}
          </Select>
          <Label htmlFor="problem-note">{t("worker.problem.note")}</Label>
          <Textarea id="problem-note" name="note" rows={3} placeholder={t("worker.problem.detailHint")} />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="rounded-full text-primary"
            onClick={(event) => {
              const form = event.currentTarget.form;
              const field = form?.elements.namedItem("note");
              if (field instanceof HTMLTextAreaElement) dictateNote(field);
            }}
          >
            {t("worker.voice.tap")}
          </Button>
          <Label htmlFor="problem-photo">{t("worker.media.photo")}</Label>
          <Input id="problem-photo" name="photo" type="file" accept="image/*" capture="environment" className="h-auto text-sm" />
          <Button type="submit" size="lg" className="h-12 w-full md:h-12">
            {t("worker.problem.submit")}
          </Button>
        </form>
        </Card>
      ) : null}

      <section className="space-y-2">
        <h2 className="font-semibold text-primary">{t("worker.problem.mine")}</h2>
        {mine.length === 0 ? <p className="text-sm text-muted-foreground">{t("worker.problem.none")}</p> : null}
        {mine.map((problem) => (
          <Card key={problem.id} className="gap-0 p-3 shadow-none">
            <div className="flex items-start gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={problemImage(problem.type)} alt="" className="size-14 shrink-0 rounded-xl object-cover" />
              <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <p className="font-semibold text-primary">{t(`worker.ptype.${problem.type}`)}</p>
              <span className="text-xs text-muted-foreground">{shortDate(problem.createdAt)}</span>
            </div>
            <p className="text-sm text-muted-foreground">
              {problem.locationText}
              {problem.cowName ? ` · ${problem.cowName}` : ""}
            </p>
            {problem.note ? <p className="mt-1 text-sm">{problem.note}</p> : null}
            {problem.photoKey ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img alt="" src={`/api/v1/media?key=${encodeURIComponent(problem.photoKey)}`} className="mt-2 h-28 w-full rounded-xl object-cover" />
            ) : null}
            <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {problem.status === "OPEN" ? t("worker.cow.pending") : t("worker.problem.resolved")}
            </p>
            {problem.status === "OPEN" && (canResolveAny || problem.reporterId === userId) ? (
              <form action={resolveProblemAction} className="mt-2">
                <input type="hidden" name="problemId" value={problem.id} />
                <input type="hidden" name="returnTo" value="/employee/problems" />
                <Button type="submit" size="sm" variant="secondary" className="rounded-full">
                  {t("worker.problem.markResolved")}
                </Button>
              </form>
            ) : null}
              </div>
            </div>
          </Card>
        ))}
      </section>
    </div>
  );
}

function dictateNote(target: HTMLTextAreaElement) {
  const speechWindow = window as Window & {
    SpeechRecognition?: new () => {
      lang: string;
      start: () => void;
      onresult: ((event: { results: { [index: number]: { [index: number]: { transcript: string } } } }) => void) | null;
    };
    webkitSpeechRecognition?: new () => {
      lang: string;
      start: () => void;
      onresult: ((event: { results: { [index: number]: { [index: number]: { transcript: string } } } }) => void) | null;
    };
  };
  const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
  if (!Recognition) return;
  const recognition = new Recognition();
  recognition.lang = "hi-IN";
  recognition.onresult = (event) => {
    const said = event.results[0]?.[0]?.transcript ?? "";
    target.value = `${target.value} ${said}`.trim();
  };
  recognition.start();
}
