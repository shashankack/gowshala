"use client";

import { useState } from "react";

import { assignTaskAction } from "@/features/owner/actions";
import { farmDateKey } from "@/lib/formatting/farm-time";
import { useT } from "@/i18n/locale-provider";
import { cn } from "@/lib/utils";
import type { HerdCow } from "@/server/worker/service";

const CATEGORIES = ["milk", "fodder", "water", "clean", "health", "general"] as const;

export function AssignForm({
  workers,
  cows,
  saved,
  error,
}: {
  workers: { userId: string; displayName: string; employeeCode: string | null }[];
  cows: HerdCow[];
  saved?: boolean;
  error?: string | null;
}) {
  const t = useT();
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("general");

  return (
    <form action={assignTaskAction} className="space-y-4">
      {saved ? <p className="rounded-2xl bg-[#e7f0ea] px-4 py-3 text-sm font-semibold text-[#214b3a]">{t("owner.assign.sent")}</p> : null}
      {error ? <p className="rounded-2xl bg-[#fde8e4] px-4 py-3 text-sm text-[#8a2e1b]">{t(error)}</p> : null}
      <input type="hidden" name="category" value={category} />
      <label className="block text-sm font-semibold text-[#214b3a]" htmlFor="assign-name">
        {t("owner.assign.taskName")}
      </label>
      <input
        id="assign-name"
        name="name"
        required
        placeholder={t("owner.assign.taskPlaceholder")}
        className="h-12 w-full rounded-2xl border border-[#214b3a]/10 bg-white px-3"
      />
      <p className="text-sm font-semibold text-[#214b3a]">{t("owner.assign.category")}</p>
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setCategory(key)}
            className={cn(
              "rounded-full px-3 py-1.5 text-sm font-semibold",
              category === key ? "bg-[#214b3a] text-[#fffdf7]" : "bg-white text-[#214b3a]",
            )}
          >
            {t(`owner.cat.${key}`)}
          </button>
        ))}
      </div>
      <label className="block text-sm font-semibold text-[#214b3a]" htmlFor="assign-worker">
        {t("owner.assign.worker")}
      </label>
      <select id="assign-worker" name="workerId" className="h-12 w-full rounded-2xl border border-[#214b3a]/10 bg-white px-3" defaultValue="">
        <option value="">{t("owner.assign.anyWorker")}</option>
        {workers.map((worker) => (
          <option key={worker.userId} value={worker.userId}>
            {worker.employeeCode ? `${worker.employeeCode} · ${worker.displayName}` : worker.displayName}
          </option>
        ))}
      </select>
      <label className="block text-sm font-semibold text-[#214b3a]" htmlFor="assign-cow">
        {t("owner.assign.cow")}
      </label>
      <select id="assign-cow" name="cowId" className="h-12 w-full rounded-2xl border border-[#214b3a]/10 bg-white px-3" defaultValue="">
        <option value="">{t("owner.assign.noCow")}</option>
        {cows.map((cow) => (
          <option key={cow.id} value={cow.id}>
            {cow.name} · {cow.tag ?? cow.internalCode}
          </option>
        ))}
      </select>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-semibold text-[#214b3a]" htmlFor="assign-date">
            {t("owner.assign.date")}
          </label>
          <input id="assign-date" name="date" type="date" required defaultValue={farmDateKey()} className="mt-1 h-12 w-full rounded-2xl border border-[#214b3a]/10 bg-white px-3" />
        </div>
        <div>
          <label className="block text-sm font-semibold text-[#214b3a]" htmlFor="assign-time">
            {t("owner.assign.time")}
          </label>
          <input id="assign-time" name="time" type="time" required defaultValue="09:00" className="mt-1 h-12 w-full rounded-2xl border border-[#214b3a]/10 bg-white px-3" />
        </div>
      </div>
      <label className="block text-sm font-semibold text-[#214b3a]" htmlFor="assign-note">
        {t("owner.assign.note")} <span className="font-normal text-[#7c8775]">({t("owner.assign.optional")})</span>
      </label>
      <textarea id="assign-note" name="note" rows={3} className="w-full rounded-2xl border border-[#214b3a]/10 bg-white px-3 py-2" />
      <button type="submit" className="h-12 w-full rounded-full bg-[#214b3a] font-semibold text-[#fffdf7]">
        {t("owner.assign.submit")}
      </button>
    </form>
  );
}
