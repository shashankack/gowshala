"use client";

import { useState } from "react";
import Link from "next/link";
import { IconChevronRight, IconPin } from "@/components/icons";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { StatusAlert } from "@/components/ui/status-alert";
import { Textarea } from "@/components/ui/textarea";
import { LiveProofRecorder } from "@/features/proof/live-recorder";
import { SpeakButton } from "@/features/worker/speak-button";
import { spokenTask } from "@/i18n/spoken-task";
import { categoryImage, farmTimeLabel, instructionSteps, isTaskDone } from "@/features/worker/format";
import {
  completeWorkerTaskAction,
  ensureTaskStartedAction,
  saveTaskNoteAction,
} from "@/features/worker/actions";
import { useT } from "@/i18n/locale-provider";
import type { WorkerTask } from "@/types/domain";

export function TaskWorkspace({ task, error }: { task: WorkerTask; error?: string | null }) {
  const t = useT();
  const done = isTaskDone(task.status);
  const needsVideo = task.proofType === "VIDEO";
  const [beforeId, setBeforeId] = useState(task.beforeProofId);
  const [afterId, setAfterId] = useState(task.afterProofId);
  const [recording, setRecording] = useState<"BEFORE" | "AFTER" | null>(null);
  const [listening, setListening] = useState(false);
  const ready = !needsVideo || Boolean((beforeId && afterId) || task.primaryProofId);
  const steps = instructionSteps(task.instructions);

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
        <img src={categoryImage(task.categoryName)} alt="" className="h-40 w-full object-cover" />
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

      {needsVideo && !done ? (
        <section className="grid gap-3">
          <ProofSlot
            title={t("worker.task.before")}
            ready={Boolean(beforeId)}
            actionLabel={t("worker.task.recordBefore")}
            onOpen={() => void openRecorder("BEFORE")}
          />
          <ProofSlot
            title={t("worker.task.after")}
            ready={Boolean(afterId)}
            actionLabel={t("worker.task.recordAfter")}
            onOpen={() => void openRecorder("AFTER")}
          />
          {recording ? (
            <LiveProofRecorder
              key={recording}
              taskId={task.id}
              minSeconds={task.proofMinSeconds}
              maxSeconds={task.proofMaxSeconds}
              proofPhase={recording}
              autoOpenCamera
              onConfirmed={(proofId) => {
                if (recording === "BEFORE") setBeforeId(proofId ?? "saved");
                if (recording === "AFTER") setAfterId(proofId ?? "saved");
                setRecording(null);
              }}
            />
          ) : null}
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
          <Textarea
            id="task-note"
            name="body"
            defaultValue={task.note ?? ""}
            rows={3}
            className="bg-secondary text-sm"
            placeholder={t("worker.media.typeOrSpeak")}
          />
          {task.quantityRequired ? (
            <p className="text-xs text-muted-foreground">
              {t("worker.task.enterData")}
              {task.quantityUnit ? ` (${task.quantityUnit})` : ""}
            </p>
          ) : null}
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
            {ready ? t("worker.task.markDone") : t("worker.task.needBoth")}
          </Button>
        </form>
      )}

      <Link href={`/employee/problems?task=${task.id}`} className="block text-center text-sm font-semibold text-destructive">
        {t("worker.task.reportProblem")}
      </Link>
    </div>
  );
}

function ProofSlot({
  title,
  ready,
  actionLabel,
  onOpen,
}: {
  title: string;
  ready: boolean;
  actionLabel: string;
  onOpen: () => void;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      onClick={onOpen}
      className="h-auto justify-between whitespace-normal rounded-2xl px-4 py-3 text-left font-normal"
    >
      <span>
        <span className="block text-sm text-muted-foreground">{title}</span>
        <span className="block font-semibold text-primary">{ready ? "✓" : actionLabel}</span>
      </span>
      <IconChevronRight className="size-5 text-muted-foreground" />
    </Button>
  );
}

type DictationSession = {
  lang: string;
  start: () => void;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onresult: ((event: { results: { [index: number]: { [index: number]: { transcript: string } } } }) => void) | null;
};
