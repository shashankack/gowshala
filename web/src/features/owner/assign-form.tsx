"use client";

import { useState } from "react";

import { assignTaskAction } from "@/features/owner/actions";
import { farmDateKey } from "@/lib/formatting/farm-time";
import { useT } from "@/i18n/locale-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { StatusAlert } from "@/components/ui/status-alert";
import { Textarea } from "@/components/ui/textarea";
import type { HerdCow } from "@/types/domain";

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
      {saved ? <StatusAlert tone="success">{t("owner.assign.sent")}</StatusAlert> : null}
      {error ? <StatusAlert tone="error">{t(error)}</StatusAlert> : null}
      <input type="hidden" name="category" value={category} />
      <div className="space-y-2">
        <Label htmlFor="assign-name">{t("owner.assign.taskName")}</Label>
        <Input
          id="assign-name"
          name="name"
          required
          placeholder={t("owner.assign.taskPlaceholder")}
        />
      </div>
      <p className="text-sm font-semibold text-primary">{t("owner.assign.category")}</p>
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((key) => (
          <Button
            key={key}
            type="button"
            size="sm"
            variant={category === key ? "default" : "outline"}
            className="rounded-full"
            onClick={() => setCategory(key)}
          >
            {t(`owner.cat.${key}`)}
          </Button>
        ))}
      </div>
      <div className="space-y-2">
      <Label htmlFor="assign-worker">{t("owner.assign.worker")}</Label>
      <Select id="assign-worker" name="workerId" defaultValue="">
        <option value="">{t("owner.assign.anyWorker")}</option>
        {workers.map((worker) => (
          <option key={worker.userId} value={worker.userId}>
            {worker.employeeCode ? `${worker.employeeCode} · ${worker.displayName}` : worker.displayName}
          </option>
        ))}
      </Select>
      </div>
      <div className="space-y-2">
      <Label htmlFor="assign-cow">{t("owner.assign.cow")}</Label>
      <Select id="assign-cow" name="cowId" defaultValue="">
        <option value="">{t("owner.assign.noCow")}</option>
        {cows.map((cow) => (
          <option key={cow.id} value={cow.id}>
            {cow.name} · {cow.tag ?? cow.internalCode}
          </option>
        ))}
      </Select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="assign-date">{t("owner.assign.date")}</Label>
          <Input id="assign-date" name="date" type="date" required defaultValue={farmDateKey()} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="assign-time">{t("owner.assign.time")}</Label>
          <Input id="assign-time" name="time" type="time" required defaultValue="09:00" />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="assign-note">
          {t("owner.assign.note")} <span className="font-normal text-muted-foreground">({t("owner.assign.optional")})</span>
        </Label>
        <Textarea id="assign-note" name="note" rows={3} />
      </div>
      <Button type="submit" size="lg" className="w-full">
        {t("owner.assign.submit")}
      </Button>
    </form>
  );
}
