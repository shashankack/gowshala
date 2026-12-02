"use client";

import { Video } from "lucide-react";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { IconPin } from "@/components/icons";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { StatusAlert } from "@/components/ui/status-alert";
import { Textarea } from "@/components/ui/textarea";
import { MilkCowBoard } from "@/features/milk/forms";
import type { TaskMilkBoard } from "@/features/milk/for-task";
import { LiveProofRecorder } from "@/features/proof/live-recorder";
import { SpeakButton } from "@/features/worker/speak-button";
import { spokenTask } from "@/i18n/spoken-task";
import { categoryImage, farmTimeLabel, instructionSteps, isTaskDone, splitTaskNote } from "@/features/worker/format";
import {
  completeWorkerTaskAction,
  ensureTaskStartedAction,
  saveTaskNoteAction,
} from "@/features/worker/actions";
import { useT } from "@/i18n/locale-provider";
import type { WorkerTask } from "@/types/domain";

export function TaskWorkspace({
  task,
  error,
  milk = null,
}: {
  task: WorkerTask;
  error?: string | null;
  milk?: TaskMilkBoard | null;
}) {
  const t = useT();
  const done = isTaskDone(task.status);
  const needsVideo = task.proofType === "VIDEO";
  const [beforeId, setBeforeId] = useState(task.beforeProofId);
  const [afterId, setAfterId] = useState(task.afterProofId);
  const [recording, setRecording] = useState<"BEFORE" | "AFTER" | null>(null);
  const [listening, setListening] = useState(false);
  const videosReady = !needsVideo || Boolean((beforeId && afterId) || task.primaryProofId);
  const milkReady = !milk || milk.recorded > 0 || !milk.sessionOpen;
  const ready = videosReady && milkReady;
  const steps = instructionSteps(task.instructions);
  const savedNote = splitTaskNote(task.note);
  const [qty, setQty] = useState(savedNote.quantity);
  const needsCow = /milk|cow|health/i.test(`${task.categoryName} ${task.name}`);

  async function openRecorder(phase: "BEFORE" | "AFTER") {
    await ensureTaskStartedAction(task.id);
    const existing = phase === "BEFORE" ? beforeId : afterId;
    if (existing) {
      await fetch("/api/v1/proofs/retake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId: task.id, phase }),
      });
      if (phase === "BEFORE") setBeforeId(null);
      else setAfterId(null);
    }
    setRecording(phase);
  }

  function dictate(target: HTMLTextAreaElement) {
    const speechWindow = window as Window & {
      SpeechRecognition?: new () => DictationSession;
      webkitSpeechRecognition?: new () => DictationSession;
    };
    const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!Recognition) return;
    const recognition = new Recognition();
    recognition.lang = "hi-IN";
    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onresult = (event) => {
      const said = event.results[0]?.[0]?.transcript ?? "";
      target.value = `${target.value} ${said}`.trim();
    };
    recognition.start();
  }

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-[1.4rem]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={categoryImage(task.categoryName)} alt="" className="h-60 w-full object-cover" />
      </div>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl font-semibold leading-tight text-primary">{task.name}</h1>
          <p className="mt-2 flex flex-wrap gap-3 text-sm text-muted-foreground">
            {task.locationName ? (
              <span className="inline-flex items-center gap-1">
                <IconPin className="size-4" /> {task.locationName}
              </span>
            ) : null}
            <span>{farmTimeLabel(task.dueStartAt)}</span>
          </p>
        </div>
        <SpeakButton label={t("worker.task.listen")} text={spokenTask(t, task)} />
      </div>

      {error ? <StatusAlert tone="error">{t(error)}</StatusAlert> : null}

      {steps.length > 0 ? (
        <Card className="gap-0 rounded-[1.4rem] p-4 shadow-none">
          <h2 className="font-semibold text-primary">{t("worker.task.steps")}</h2>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm leading-relaxed text-foreground/80">
            {steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </Card>
      ) : null}

      {milk && !done ? (
        <section className="space-y-3">
          <div>
            <h2 className="font-semibold text-primary">{t("worker.task.recordMilk")}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{t("worker.task.milkHint")}</p>
          </div>
          <MilkCowBoard
            sessionId={milk.sessionId}
            sessionOpen={milk.sessionOpen}
            board={milk.board}
          />
        </section>
      ) : null}

      {needsVideo && !done ? (
        <section className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <ProofCard
              title={t("worker.task.before")}
              ready={Boolean(beforeId)}
              proofId={beforeId}
              active={recording === "BEFORE"}
              actionLabel={t("worker.task.recordBefore")}
              retakeLabel={t("proof.recorder.retake")}
              onOpen={() => void openRecorder("BEFORE")}
            >
              {recording === "BEFORE" ? (
                <LiveProofRecorder
                  key="BEFORE"
                  taskId={task.id}
                  minSeconds={task.proofMinSeconds}
                  maxSeconds={task.proofMaxSeconds}
                  proofPhase="BEFORE"
                  autoOpenCamera
                  compact
                  variant="plain"
                  onConfirmed={(proofId) => {
                    setBeforeId(proofId ?? "saved");
                    setRecording(null);
                  }}
                />
              ) : null}
            </ProofCard>
            <ProofCard
              title={t("worker.task.after")}
              ready={Boolean(afterId)}
              proofId={afterId}
              active={recording === "AFTER"}
              actionLabel={t("worker.task.recordAfter")}
              retakeLabel={t("proof.recorder.retake")}
              onOpen={() => void openRecorder("AFTER")}
            >
              {recording === "AFTER" ? (
                <LiveProofRecorder
                  key="AFTER"
                  taskId={task.id}
                  minSeconds={task.proofMinSeconds}
                  maxSeconds={task.proofMaxSeconds}
                  proofPhase="AFTER"
                  autoOpenCamera
                  compact
                  variant="plain"
                  onConfirmed={(proofId) => {
                    setAfterId(proofId ?? "saved");
                    setRecording(null);
                  }}
                />
              ) : null}
            </ProofCard>
          </div>
          <p className="text-sm text-muted-foreground">
            {t("worker.video.hint", { min: task.proofMinSeconds, max: task.proofMaxSeconds })}
          </p>
        </section>
      ) : null}

      {!done ? (
        <Card className="rounded-[1.4rem] p-4 shadow-none">
        <form action={saveTaskNoteAction} className="space-y-2">
          <input type="hidden" name="taskId" value={task.id} />
          <Label htmlFor="task-note" className="font-semibold text-primary">
            {t("worker.task.addNote")}
          </Label>
          {task.quantityRequired ? (
            <div>
              <p className="text-sm font-semibold text-primary">{t("worker.task.enterData")}</p>
              <div className="mt-2 flex items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  className="size-12 rounded-full text-xl text-primary"
                  onClick={() => setQty((value) => bumpQty(value, -1, task.quantityUnit))}
                >
                  −
                </Button>
                <input
                  name="quantity"
                  inputMode="decimal"
                  value={qty}
                  onChange={(event) => setQty(event.target.value.replace(/[^\d.]/g, ""))}
                  className="h-12 w-24 rounded-2xl bg-secondary text-center font-display text-2xl text-primary outline-none"
                />
                <Button
                  type="button"
                  variant="secondary"
                  className="size-12 rounded-full text-xl text-primary"
                  onClick={() => setQty((value) => bumpQty(value, 1, task.quantityUnit))}
                >
                  +
                </Button>
                {task.quantityUnit ? <span className="text-sm text-muted-foreground">{task.quantityUnit}</span> : null}
                <input type="hidden" name="unit" value={task.quantityUnit ?? ""} />
              </div>
            </div>
          ) : null}
          <Textarea
            id="task-note"
            name="body"
            defaultValue={savedNote.text}
            rows={3}
            className="bg-secondary text-sm"
            placeholder={t("worker.media.typeOrSpeak")}
          />
          <div className="flex gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="rounded-full text-primary"
              onClick={(event) => {
                const form = event.currentTarget.form;
                const field = form?.elements.namedItem("body");
                if (field instanceof HTMLTextAreaElement) dictate(field);
              }}
            >
              {listening ? t("worker.voice.listening") : t("worker.voice.tap")}
            </Button>
            <Button type="submit" size="sm" className="rounded-full">
              {t("common.save")}
            </Button>
          </div>
        </form>
        </Card>
      ) : null}

      {done ? (
        <StatusAlert tone="success">{t("worker.task.done")}</StatusAlert>
      ) : (
        <form action={completeWorkerTaskAction}>
          <input type="hidden" name="taskId" value={task.id} />
          <Button type="submit" size="lg" disabled={!ready} className="h-12 w-full md:h-12">
            {ready
              ? t("worker.task.markDone")
              : videosReady
                ? t("worker.task.needMilk")
                : t("worker.task.needBoth")}
          </Button>
        </form>
      )}

      {needsCow && !milk ? (
        <Link href="/employee/scan" className="block text-center text-sm font-semibold text-primary">
          {t("worker.today.scanCow")}
        </Link>
      ) : null}
      <Link href={`/employee/problems?task=${task.id}`} className="block text-center text-sm font-semibold text-destructive">
        {t("worker.task.reportProblem")}
      </Link>
    </div>
  );
}

function ProofCard({
  title,
  ready,
  proofId,
  active,
  actionLabel,
  retakeLabel,
  onOpen,
  children,
}: {
  title: string;
  ready: boolean;
  proofId: string | null;
  active: boolean;
  actionLabel: string;
  retakeLabel: string;
  onOpen: () => void;
  children?: ReactNode;
}) {
  const savedClip = proofId && proofId !== "saved" ? proofId : null;

  return (
    <Card className={`gap-3 rounded-[1.4rem] p-3 shadow-none ${active ? "ring-2 ring-primary" : ""}`}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-primary">{title}</h2>
        {ready ? <span className="text-xs font-semibold text-primary">✓</span> : null}
      </div>
      {children ?? (
        savedClip ? (
          <video
            key={savedClip}
            controls
            playsInline
            className="aspect-[3/4] w-full rounded-xl bg-black object-cover"
            src={`/api/v1/proofs/${savedClip}/media`}
          />
        ) : (
          <button
            type="button"
            onClick={onOpen}
            className="grid aspect-[3/4] w-full place-items-center rounded-xl bg-secondary text-primary"
          >
            <Video className="size-8" strokeWidth={1.75} />
          </button>
        )
      )}
      {children ? null : (
        <Button
          type="button"
          size="sm"
          variant={ready ? "secondary" : "default"}
          className="h-auto min-h-9 w-full whitespace-normal px-2 py-2 text-center leading-tight"
          onClick={onOpen}
        >
          {ready ? retakeLabel : actionLabel}
        </Button>
      )}
    </Card>
  );
}

function bumpQty(value: string, direction: number, unit: string | null) {
  const step = unit && /l|litre|ली/i.test(unit) ? 0.5 : 1;
  const next = Math.max(0, (Number(value) || 0) + direction * step);
  return String(Math.round(next * 10) / 10);
}

type DictationSession = {
  lang: string;
  start: () => void;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onresult: ((event: { results: { [index: number]: { [index: number]: { transcript: string } } } }) => void) | null;
};
