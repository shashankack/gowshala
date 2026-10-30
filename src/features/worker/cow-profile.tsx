"use client";

import { useState } from "react";
import { IconAlert, IconCalendar, IconMilk } from "@/components/icons";

import { CowFace } from "@/components/worker/mark";
import { addMedicalAction, logCowMilkAction, reportEmergencyAction, resolveMedicalAction } from "@/features/worker/actions";
import { shortDate } from "@/features/worker/format";
import { useT } from "@/i18n/locale-provider";
import type { CowProfile } from "@/server/worker/service";

export function CowProfileView({
  profile,
  error,
  saved,
}: {
  profile: CowProfile;
  error?: string | null;
  saved?: string | null;
}) {
  const t = useT();
  const { cow } = profile;
  const max = Math.max(1, ...profile.series.map((point) => point.litres));
  const [sheet, setSheet] = useState<"milk" | "emergency" | "checkup" | "report" | null>(null);

  return (
    <div className="space-y-4">
      {error ? <p className="rounded-2xl bg-[#fde8e4] px-4 py-3 text-sm text-[#8a2e1b]">{t(error)}</p> : null}
      {saved ? <p className="rounded-2xl bg-[#e7f0ea] px-4 py-3 text-sm font-semibold text-[#214b3a]">{t(`worker.saved.${saved}`)}</p> : null}

      <section className="flex items-center gap-4 rounded-[1.5rem] bg-[#fffdf7] p-4">
        <CowFace name={cow.name} className="size-20" />
        <div>
          <h2 className="font-display text-3xl text-[#214b3a]">{cow.name}</h2>
          <p className="text-sm text-[#5c675c]">
            {cow.tag ?? cow.internalCode}
            {cow.breed ? ` · ${cow.breed}` : ""}
          </p>
          <div className="mt-2 flex gap-2 text-xs font-semibold text-[#5c675c]">
            {cow.shed ? <span className="rounded-full bg-[#f3eee4] px-2 py-1">{cow.shed}</span> : null}
            <span className="rounded-full bg-[#e7f0ea] px-2 py-1">{t(`worker.cow.${cow.kind}`)}</span>
          </div>
        </div>
      </section>

      <section className="rounded-[1.5rem] bg-[#fffdf7] p-4">
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-semibold text-[#214b3a]">{t("worker.cow.milkTrend")}</h2>
          <p className="text-xs text-[#7c8775]">
            {t("worker.cow.avg")} {profile.averageLitres} {t("worker.common.litres")}
          </p>
        </div>
        <div className="mt-4 flex h-28 items-end gap-2">
          {profile.series.map((point) => (
            <div key={point.dateKey} className="flex flex-1 flex-col items-center gap-1">
              <span className="text-[10px] text-[#7c8775]">{point.litres || ""}</span>
              <div className="flex h-16 w-full items-end">
                <div
                  className="w-full rounded-t-md bg-[#e7c98a]"
                  style={{ height: `${Math.max(6, (point.litres / max) * 100)}%` }}
                />
              </div>
              <span className="text-[10px] text-[#7c8775]">{point.day}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between rounded-2xl bg-[#f6f1e6] px-3 py-3 text-sm">
          <span>{t("worker.cow.todaysMilk")}</span>
          <span className="font-semibold">
            {profile.todayLitres} {t("worker.common.litres")}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setSheet("milk")}
          className="mt-3 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#214b3a] font-semibold text-[#fffdf7]"
        >
          <IconMilk className="size-4" /> {t("worker.cow.logMilk")}
        </button>
      </section>

      <section className="space-y-3 rounded-[1.5rem] bg-[#fffdf7] p-4">
        <h2 className="font-semibold text-[#214b3a]">{t("worker.cow.health")}</h2>
        <div className="flex items-center justify-between rounded-2xl bg-[#f6f1e6] px-3 py-3">
          <div>
            <p className="text-xs text-[#7c8775]">{t("worker.cow.lastCheckup")}</p>
            <p className="font-semibold text-[#214b3a]">
              {profile.lastCheckup ? shortDate(profile.lastCheckup) : t("worker.cow.noCheckup")}
            </p>
          </div>
          <IconCalendar className="size-5 text-[#7c8775]" />
        </div>
        <p className="text-sm text-[#7c8775]">{t("worker.cow.monthlyHint")}</p>
        <button
          type="button"
          onClick={() => setSheet("emergency")}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#c44732] font-semibold text-white"
        >
          <IconAlert className="size-4" /> {t("worker.cow.reportEmergency")}
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setSheet("report")} className="rounded-2xl border border-[#214b3a]/10 px-3 py-4 text-sm font-semibold text-[#214b3a]">
            {t("worker.cow.addReport")}
          </button>
          <button type="button" onClick={() => setSheet("checkup")} className="rounded-2xl border border-[#214b3a]/10 px-3 py-4 text-sm font-semibold text-[#214b3a]">
            {t("worker.cow.addCheckup")}
          </button>
        </div>
        <h3 className="pt-2 text-xs font-bold uppercase tracking-[0.14em] text-[#7c8775]">{t("worker.cow.medicalHistory")}</h3>
        {profile.records.length === 0 ? (
          <p className="text-sm text-[#7c8775]">{t("worker.cow.noMedical")}</p>
        ) : (
          <ul className="space-y-2">
            {profile.records.map((record) => (
              <li key={record.id} className="rounded-2xl border border-[#214b3a]/10 px-3 py-3">
                <div className="flex items-center gap-2 text-sm">
                  <span className="font-semibold text-[#214b3a]">{t(`worker.med.${record.kind}`)}</span>
                  <span className="text-[#7c8775]">{shortDate(record.recordedAt)}</span>
                  {record.status === "OPEN" ? (
                    <span className="rounded-full bg-[#fde8e4] px-2 py-0.5 text-[11px] font-semibold text-[#a33b24]">
                      {t("worker.cow.pending")}
                    </span>
                  ) : null}
                </div>
                {record.note ? <p className="mt-1 text-sm text-[#3d4a40]">{record.note}</p> : null}
                {record.photoKey ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/api/media?key=${encodeURIComponent(record.photoKey)}`} alt="" className="mt-2 h-24 w-full rounded-xl object-cover" />
                ) : null}
                {record.status === "OPEN" ? (
                  <form action={resolveMedicalAction} className="mt-2">
                    <input type="hidden" name="recordId" value={record.id} />
                    <input type="hidden" name="cowId" value={cow.id} />
                    <button type="submit" className="rounded-full bg-[#f3eee4] px-3 py-1.5 text-xs font-semibold text-[#214b3a]">
                      {t("worker.cow.markResolved")}
                    </button>
                  </form>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      {sheet === "milk" ? (
        <Sheet title={t("worker.cow.logMilk")} onClose={() => setSheet(null)}>
          <form action={logCowMilkAction} className="space-y-3">
            <input type="hidden" name="cowId" value={cow.id} />
            <label className="block text-sm font-semibold" htmlFor="litres">
              {t("worker.common.litres")}
            </label>
            <input id="litres" name="litres" type="number" min="0" max="80" step="0.1" required className="h-12 w-full rounded-2xl border border-[#214b3a]/10 px-3" />
            <button type="submit" className="h-12 w-full rounded-full bg-[#214b3a] font-semibold text-[#fffdf7]">
              {t("common.save")}
            </button>
          </form>
        </Sheet>
      ) : null}
      {sheet === "emergency" ? (
        <Sheet title={t("worker.cow.emergencyWhat")} onClose={() => setSheet(null)}>
          <form action={reportEmergencyAction} className="space-y-3">
            <input type="hidden" name="cowId" value={cow.id} />
            <textarea name="note" required rows={4} className="w-full rounded-2xl border border-[#214b3a]/10 px-3 py-2" placeholder={t("worker.problem.detailHint")} />
            <button type="submit" className="h-12 w-full rounded-full bg-[#c44732] font-semibold text-white">
              {t("worker.problem.submit")}
            </button>
          </form>
        </Sheet>
      ) : null}
      {sheet === "checkup" || sheet === "report" ? (
        <Sheet title={sheet === "checkup" ? t("worker.cow.addCheckup") : t("worker.cow.addReport")} onClose={() => setSheet(null)}>
          <form action={addMedicalAction} className="space-y-3">
            <input type="hidden" name="cowId" value={cow.id} />
            <input type="hidden" name="kind" value={sheet === "checkup" ? "checkup" : "report"} />
            <textarea name="note" required rows={4} className="w-full rounded-2xl border border-[#214b3a]/10 px-3 py-2" />
            <input name="photo" type="file" accept="image/*" capture="environment" className="text-sm" />
            <button type="submit" className="h-12 w-full rounded-full bg-[#214b3a] font-semibold text-[#fffdf7]">
              {t("common.save")}
            </button>
          </form>
        </Sheet>
      ) : null}
    </div>
  );
}

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#214b3a]/35">
      <button type="button" aria-label={title} className="absolute inset-0" onClick={onClose} />
      <div className="relative w-full max-w-lg rounded-t-3xl bg-[#fffdf7] p-5 pb-8">
        <h2 className="font-display text-2xl text-[#214b3a]">{title}</h2>
        <div className="mt-3">{children}</div>
      </div>
    </div>
  );
}
