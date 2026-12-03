"use client";

import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { ProofVideo } from "@/features/proof/proof-video";
import { farmTimeLabel } from "@/features/worker/format";
import { useT } from "@/i18n/locale-provider";
import type { OwnerStory } from "@/types/domain";

type Clip = {
  key: string;
  taskName: string;
  category: string;
  worker: string;
  at: string;
  mainId: string;
  beforeId: string | null;
  seconds: number;
};

function clipsFrom(stories: OwnerStory[]): Clip[] {
  const byTask = new Map<string, OwnerStory[]>();
  for (const story of stories) {
    const rows = byTask.get(story.taskId) ?? [];
    rows.push(story);
    byTask.set(story.taskId, rows);
  }
  const clips: Clip[] = [];
  for (const [taskId, rows] of byTask) {
    const before = rows.find((row) => row.phase === "BEFORE");
    const after = rows.find((row) => row.phase === "AFTER") ?? rows.find((row) => row.phase !== "BEFORE");
    const main = after ?? before;
    if (!main) continue;
    clips.push({
      key: taskId,
      taskName: main.taskName,
      category: main.categoryName,
      worker: main.workerName,
      at: main.at,
      mainId: main.proofId,
      beforeId: before && before.proofId !== main.proofId ? before.proofId : null,
      seconds: Math.min(12, Math.max(4, main.durationSeconds ?? 5)),
    });
  }
  return clips.sort((a, b) => a.at.localeCompare(b.at));
}

export function MomentPlayer({
  stories,
  mode,
  area,
}: {
  stories: OwnerStory[];
  mode: "story" | "recap";
  area?: string;
}) {
  const t = useT();
  const router = useRouter();
  const clips = useMemo(() => {
    const all = clipsFrom(stories);
    if (mode === "story" && area) {
      const matched = all.filter((clip) => clip.category === area);
      return matched.length > 0 ? matched : all;
    }
    return all;
  }, [stories, mode, area]);
  const [index, setIndex] = useState(0);
  const [grown, setGrown] = useState(false);
  const [finished, setFinished] = useState(false);
  const clip = clips[index];

  useEffect(() => {
    setGrown(false);
    const frame = requestAnimationFrame(() => setGrown(true));
    return () => cancelAnimationFrame(frame);
  }, [index, clip?.key]);

  useEffect(() => {
    if (!clip || finished) return;
    const timer = window.setTimeout(() => go(1), clip.seconds * 1000);
    return () => window.clearTimeout(timer);
  }, [index, clip?.key, clip?.seconds, finished]);

  function close() {
    router.push(mode === "recap" ? "/admin" : "/admin/stories");
  }

  function go(step: number) {
    const next = index + step;
    if (next >= clips.length) {
      if (mode === "recap") setFinished(true);
      else close();
      return;
    }
    setIndex(Math.max(0, next));
  }

  if (clips.length === 0 || !clip) {
    return (
      <div className="fixed inset-0 z-50 grid place-items-center bg-black px-8 text-center text-white">
        <div>
          <p>{t("owner.activity.empty")}</p>
          <button type="button" onClick={close} className="mt-4 rounded-full bg-white/15 px-5 py-2 font-semibold">
            {t("owner.recap.finished")}
          </button>
        </div>
      </div>
    );
  }

  if (finished) {
    return (
      <div className="fixed inset-0 z-50 grid place-items-center bg-primary px-8 text-center text-primary-foreground">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-primary-foreground/70">{t("owner.recap.eyebrow")}</p>
          <h1 className="mt-2 font-display text-4xl font-semibold">{t("owner.recap.title")}</h1>
          <p className="mt-2 text-primary-foreground/80">{t("owner.recap.subtitle")}</p>
          <button type="button" onClick={close} className="mt-6 rounded-full bg-primary-foreground px-5 py-2 font-semibold text-primary">
            {t("owner.recap.finished")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-black text-white">
      <ProofVideo
        proofId={clip.mainId}
        autoPlay
        muted
        controls={false}
        className="absolute inset-0 h-full w-full object-cover"
        onEnded={() => go(1)}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/70" />
      <div className="absolute inset-x-0 top-0 z-20 px-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="flex gap-1">
          {clips.map((item, itemIndex) => (
            <span key={item.key} className="h-1 flex-1 overflow-hidden rounded-full bg-white/30">
              <span
                className="block h-full bg-white"
                style={{
                  width: itemIndex < index ? "100%" : itemIndex === index && grown ? "100%" : "0%",
                  transition: itemIndex === index && grown ? `width ${item.seconds}s linear` : undefined,
                }}
              />
            </span>
          ))}
        </div>
        <div className="mt-3 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-semibold">{clip.category}</p>
            <p className="truncate text-sm text-white/80">
              {clip.worker} · {farmTimeLabel(clip.at)}
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label={t("owner.recap.finished")}
            className="grid size-10 shrink-0 place-items-center rounded-full bg-black/40"
          >
            <X className="size-5" />
          </button>
        </div>
      </div>
      <button
        type="button"
        aria-label={t("owner.stories.before")}
        className="absolute inset-y-0 left-0 z-10 w-1/3"
        onClick={() => go(-1)}
      />
      <button
        type="button"
        aria-label={t("owner.stories.after")}
        className="absolute inset-y-0 right-0 z-10 w-2/3"
        onClick={() => go(1)}
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end gap-3 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        {clip.beforeId ? (
          <ProofVideo
            proofId={clip.beforeId}
            muted
            autoPlay
            loop
            controls={false}
            className="pointer-events-none h-24 w-16 rounded-xl object-cover ring-2 ring-white/80"
          />
        ) : null}
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-[0.14em] text-white/70">
            {mode === "recap" ? t("owner.recap.eyebrow") : clip.category}
          </p>
          <p className="font-display text-2xl font-semibold">{clip.taskName}</p>
        </div>
      </div>
    </div>
  );
}
