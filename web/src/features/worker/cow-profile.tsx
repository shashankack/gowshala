"use client";

import { useState } from "react";
import { IconAlert, IconCalendar, IconMilk } from "@/components/icons";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusAlert } from "@/components/ui/status-alert";
import { Textarea } from "@/components/ui/textarea";
import { CowFace } from "@/components/worker/mark";
import { addMedicalAction, logCowMilkAction, reportEmergencyAction, resolveMedicalAction } from "@/features/worker/actions";
import { shortDate } from "@/features/worker/format";
import { useT } from "@/i18n/locale-provider";
import type { CowProfile } from "@/types/domain";

export function CowProfileView({
  profile,
  error,
  saved,
  readOnly = false,
  problems = [],
}: {
  profile: CowProfile;
  error?: string | null;
  saved?: string | null;
  readOnly?: boolean;
  problems?: { id: string; title: string; detail: string }[];
}) {
  const t = useT();
  const { cow } = profile;
  const max = Math.max(1, ...profile.series.map((point) => point.litres));
  const [sheet, setSheet] = useState<"milk" | "emergency" | "checkup" | "report" | null>(null);

  return (
    <div className="space-y-4">
      {error ? <StatusAlert tone="error">{t(error)}</StatusAlert> : null}
      {saved ? <StatusAlert tone="success">{t(`worker.saved.${saved}`)}</StatusAlert> : null}

      <Card className="flex-row items-center gap-4 rounded-[1.5rem] p-4 shadow-none">
        <CowFace name={cow.name} className="size-20" />
        <div>
          <h2 className="font-display text-3xl text-primary">{cow.name}</h2>
          <p className="text-sm text-muted-foreground">
            {cow.tag ?? cow.internalCode}
            {cow.breed ? ` · ${cow.breed}` : ""}
          </p>
          <div className="mt-2 flex gap-2 text-xs font-semibold text-muted-foreground">
            {cow.shed ? <Badge variant="secondary" className="px-2 py-1">{cow.shed}</Badge> : null}
            <Badge variant="secondary" className="px-2 py-1">{t(`worker.cow.${cow.kind}`)}</Badge>
          </div>
        </div>
      </Card>

      <Card className="gap-0 rounded-[1.5rem] p-4 shadow-none">
        <h2 className="font-semibold text-primary">{t("worker.cow.milkTrend")}</h2>
        <div className="mt-4 flex h-28 items-end gap-2">
          {profile.series.map((point) => (
            <div key={point.dateKey} className="flex flex-1 flex-col items-center gap-1">
              <span className="text-[10px] text-muted-foreground">{point.litres || ""}</span>
              <div className="flex h-16 w-full items-end">
                <div
                  className="w-full rounded-t-md bg-accent"
                  style={{ height: `${Math.max(6, (point.litres / max) * 100)}%` }}
                />
              </div>
              <span className="text-[10px] text-muted-foreground">{point.day}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-end justify-between rounded-2xl bg-secondary px-3 py-3">
          <div>
            <p className="text-xs text-muted-foreground">{t("worker.cow.todaysMilk")}</p>
            <p className="font-display text-4xl font-semibold text-primary">
              {profile.todayLitres} <span className="text-base font-normal text-muted-foreground">{t("worker.common.litres")}</span>
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted-foreground">{t("worker.cow.avg")}</p>
            <p className="font-display text-2xl font-semibold text-primary">{profile.averageLitres}</p>
          </div>
        </div>
        {readOnly ? null : (
          <Button type="button" size="lg" className="mt-3 h-12 w-full md:h-12" onClick={() => setSheet("milk")}>
            <IconMilk className="size-4" /> {t("worker.cow.logMilk")}
          </Button>
        )}
      </Card>

      <Card className="gap-3 rounded-[1.5rem] p-4 shadow-none">
        <h2 className="font-semibold text-primary">{t("worker.cow.health")}</h2>
        <div className="flex items-center justify-between rounded-2xl bg-secondary px-3 py-3">
          <div>
            <p className="text-xs text-muted-foreground">{t("worker.cow.lastCheckup")}</p>
            <p className="font-semibold text-primary">
              {profile.lastCheckup ? shortDate(profile.lastCheckup) : t("worker.cow.noCheckup")}
            </p>
          </div>
          <IconCalendar className="size-5 text-muted-foreground" />
        </div>
        <p className="text-sm text-muted-foreground">{t("worker.cow.monthlyHint")}</p>
        {readOnly ? null : (
          <>
            <Button type="button" variant="destructive" size="lg" className="h-12 w-full md:h-12" onClick={() => setSheet("emergency")}>
              <IconAlert className="size-4" /> {t("worker.cow.reportEmergency")}
            </Button>
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant="outline" className="h-auto rounded-2xl px-3 py-4 text-primary" onClick={() => setSheet("report")}>
                {t("worker.cow.addReport")}
              </Button>
              <Button type="button" variant="outline" className="h-auto rounded-2xl px-3 py-4 text-primary" onClick={() => setSheet("checkup")}>
                {t("worker.cow.addCheckup")}
              </Button>
            </div>
          </>
        )}
        {problems.length > 0 ? (
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">{t("owner.attention.title")}</h3>
            {problems.map((problem) => (
              <div key={problem.id} className="rounded-2xl bg-destructive/10 px-3 py-2">
                <p className="font-semibold text-primary">{problem.title}</p>
                <p className="text-sm text-muted-foreground">{problem.detail}</p>
              </div>
            ))}
          </div>
        ) : null}
        <h3 className="pt-2 text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">{t("worker.cow.medicalHistory")}</h3>
        {profile.records.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("worker.cow.noMedical")}</p>
        ) : (
          <ul className="space-y-2">
            {profile.records.map((record) => (
              <li key={record.id} className="rounded-2xl border border-border px-3 py-3">
                <div className="flex items-center gap-2 text-sm">
                  <span className="font-semibold text-primary">{t(`worker.med.${record.kind}`)}</span>
                  <span className="text-muted-foreground">{shortDate(record.recordedAt)}</span>
                  {record.status === "OPEN" ? (
                    <Badge variant="secondary" className="bg-destructive/10 px-2 py-0.5 text-[11px] font-semibold text-destructive">
                      {t("worker.cow.pending")}
                    </Badge>
                  ) : null}
                </div>
                {record.note ? <p className="mt-1 text-sm text-foreground/80">{record.note}</p> : null}
                {record.photoKey ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/api/v1/media?key=${encodeURIComponent(record.photoKey)}`} alt="" className="mt-2 h-24 w-full rounded-xl object-cover" />
                ) : null}
                {record.status === "OPEN" ? (
                  <form action={resolveMedicalAction} className="mt-2">
                    <input type="hidden" name="recordId" value={record.id} />
                    <input type="hidden" name="cowId" value={cow.id} />
                    <Button type="submit" size="sm" variant="secondary" className="rounded-full text-primary">
                      {t("worker.cow.markResolved")}
                    </Button>
                  </form>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Card>

      {sheet === "milk" ? (
        <Sheet title={t("worker.cow.logMilk")} onClose={() => setSheet(null)}>
          <form action={logCowMilkAction} className="space-y-3">
            <input type="hidden" name="cowId" value={cow.id} />
            <Label htmlFor="litres">{t("worker.common.litres")}</Label>
            <Input id="litres" name="litres" type="number" min="0" max="80" step="0.1" required />
            <Button type="submit" size="lg" className="h-12 w-full md:h-12">
              {t("common.save")}
            </Button>
          </form>
        </Sheet>
      ) : null}
      {sheet === "emergency" ? (
        <Sheet title={t("worker.cow.emergencyWhat")} onClose={() => setSheet(null)}>
          <form action={reportEmergencyAction} className="space-y-3">
            <input type="hidden" name="cowId" value={cow.id} />
            <Textarea name="note" required rows={4} placeholder={t("worker.problem.detailHint")} />
            <Button type="submit" variant="destructive" size="lg" className="h-12 w-full md:h-12">
              {t("worker.problem.submit")}
            </Button>
          </form>
        </Sheet>
      ) : null}
      {sheet === "checkup" || sheet === "report" ? (
        <Sheet title={sheet === "checkup" ? t("worker.cow.addCheckup") : t("worker.cow.addReport")} onClose={() => setSheet(null)}>
          <form action={addMedicalAction} className="space-y-3">
            <input type="hidden" name="cowId" value={cow.id} />
            <input type="hidden" name="kind" value={sheet === "checkup" ? "checkup" : "report"} />
            <Textarea name="note" required rows={4} />
            <Input name="photo" type="file" accept="image/*" capture="environment" className="h-auto text-sm" />
            <Button type="submit" size="lg" className="h-12 w-full md:h-12">
              {t("common.save")}
            </Button>
          </form>
        </Sheet>
      ) : null}
    </div>
  );
}

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-primary/35">
      <Button
        type="button"
        variant="ghost"
        aria-label={title}
        className="absolute inset-0 size-full rounded-none hover:bg-transparent"
        onClick={onClose}
      />
      <div className="relative w-full max-w-lg rounded-t-3xl bg-card p-5 pb-8">
        <h2 className="font-display text-2xl text-primary">{title}</h2>
        <div className="mt-3">{children}</div>
      </div>
    </div>
  );
}
