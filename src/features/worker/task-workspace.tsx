"use client";

import { useState } from "react";
import Link from "next/link";
import { IconChevronRight, IconPin } from "@/components/icons";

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
import type { WorkerTask } from "@/server/worker/service";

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
      await fetch("/api/proofs/retake", {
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
          <h1 className="font-display text-4xl font-semibold leading-tight text-[#214b3a]">{task.name}</h1>
          <p className="mt-2 flex flex-wrap gap-3 text-sm text-[#5c675c]">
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

      {error ? <p className="rounded-2xl bg-[#fde8e4] px-4 py-3 text-sm text-[#8a2e1b]">{t(error)}</p> : null}

      {steps.length > 0 ? (
        <section className="rounded-[1.4rem] bg-[#fffdf7] p-4">
          <h2 className="font-semibold text-[#214b3a]">{t("worker.task.steps")}</h2>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm leading-relaxed text-[#3d4a40]">
            {steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>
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
          <p className="text-sm text-[#7c8775]">
            {t("worker.video.hint", { min: task.proofMinSeconds, max: task.proofMaxSeconds })}
          </p>
        </section>
      ) : null}

      {!done ? (
        <form action={saveTaskNoteAction} className="space-y-2 rounded-[1.4rem] bg-[#fffdf7] p-4">
          <input type="hidden" name="taskId" value={task.id} />
          <label className="block text-sm font-semibold text-[#214b3a]" htmlFor="task-note">
            {t("worker.task.addNote")}
          </label>
          <textarea
            id="task-note"
            name="body"
            defaultValue={task.note ?? ""}
            rows={3}
            className="w-full rounded-2xl border border-[#214b3a]/10 bg-[#fbf8f2] px-3 py-2 text-sm"
            placeholder={t("worker.media.typeOrSpeak")}
          />
          {task.quantityRequired ? (
            <p className="text-xs text-[#7c8775]">
              {t("worker.task.enterData")}
              {task.quantityUnit ? ` (${task.quantityUnit})` : ""}
            </p>
          ) : null}
          <div className="flex gap-2">
            <button
              type="button"
              className="rounded-full bg-[#f3eee4] px-4 py-2 text-sm font-semibold text-[#214b3a]"
              onClick={(event) => {
                const form = event.currentTarget.form;
                const field = form?.elements.namedItem("body");
                if (field instanceof HTMLTextAreaElement) dictate(field);
              }}
            >
              {listening ? t("worker.voice.listening") : t("worker.voice.tap")}
            </button>
            <button type="submit" className="rounded-full bg-[#214b3a] px-4 py-2 text-sm font-semibold text-[#fffdf7]">
              {t("common.save")}
            </button>
          </div>
        </form>
      ) : null}

      {done ? (
        <p className="rounded-2xl bg-[#e7f0ea] px-4 py-3 font-semibold text-[#214b3a]">{t("worker.task.done")}</p>
      ) : (
        <form action={completeWorkerTaskAction}>
          <input type="hidden" name="taskId" value={task.id} />
          <button
            type="submit"
            disabled={!ready}
            className="h-12 w-full rounded-full bg-[#214b3a] text-base font-semibold text-[#fffdf7] disabled:opacity-40"
          >
            {ready ? t("worker.task.markDone") : t("worker.task.needBoth")}
          </button>
        </form>
      )}

      <Link href={`/employee/problems?task=${task.id}`} className="block text-center text-sm font-semibold text-[#a33b24]">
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
    <button type="button" onClick={onOpen} className="flex items-center justify-between rounded-2xl bg-[#fffdf7] px-4 py-3 text-left">
      <span>
        <span className="block text-sm text-[#7c8775]">{title}</span>
        <span className="block font-semibold text-[#214b3a]">{ready ? "✓" : actionLabel}</span>
      </span>
      <IconChevronRight className="size-5 text-[#7c8775]" />
    </button>
  );
}

type DictationSession = {
  lang: string;
  start: () => void;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onresult: ((event: { results: { [index: number]: { [index: number]: { transcript: string } } } }) => void) | null;
};
