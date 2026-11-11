"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { StatusAlert } from "@/components/ui/status-alert";
import {
  openMilkSessionAction,
  saveMilkEntryAction,
  type FormState,
} from "@/features/milk/actions";
import { useT } from "@/i18n/locale-provider";

const initial: FormState = {};

export function OpenMilkSessionForm({
  defaultShift,
  returnTo = "/admin/milk",
}: {
  defaultShift: "MORNING" | "EVENING" | "CUSTOM";
  returnTo?: string;
}) {
  const t = useT();
  const [state, action, pending] = useActionState(openMilkSessionAction, initial);

  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <input type="hidden" name="returnTo" value={returnTo} />
      <div className="space-y-2">
        <Label htmlFor="milk-shift">{t("forms.milk.shiftLabel")}</Label>
        <Select id="milk-shift" name="shift" defaultValue={defaultShift}>
          <option value="MORNING">{t("milk.shift.MORNING")}</option>
          <option value="EVENING">{t("milk.shift.EVENING")}</option>
          <option value="CUSTOM">{t("milk.shift.CUSTOM")}</option>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="milk-notes">{t("forms.milk.notesOptionalLabel")}</Label>
        <Input id="milk-notes" name="notes" placeholder={t("forms.milk.notesPlaceholder")} />
      </div>
      {state.error ? <StatusAlert tone="error" className="sm:col-span-2">{state.error}</StatusAlert> : null}
      <Button type="submit" disabled={pending} className="sm:col-span-2">
        {pending ? t("common.saving") : t("forms.milk.submitOpenSession")}
      </Button>
    </form>
  );
}

export function MilkEntryForm({
  sessionId,
  cowId,
  cowName,
  tagLabel,
  initialLitres,
  onSaved,
}: {
  sessionId: string;
  cowId: string;
  cowName: string;
  tagLabel: string;
  initialLitres?: number | null;
  onSaved?: (cowId: string) => void;
}) {
  const t = useT();
  const router = useRouter();
  const [state, action, pending] = useActionState(saveMilkEntryAction, initial);
  const litresRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state.success) {
      router.refresh();
      onSaved?.(cowId);
    }
  }, [state.success, onSaved, cowId, router]);

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="sessionId" value={sessionId} />
      <input type="hidden" name="cowId" value={cowId} />
      <div>
        <p className="font-display text-xl font-semibold">{cowName}</p>
        <p className="text-sm text-muted-foreground">{tagLabel}</p>
      </div>
      <div className="space-y-2">
        <Label htmlFor={`litres-${cowId}`}>{t("forms.milk.litresLabel")}</Label>
        <Input
          ref={litresRef}
          id={`litres-${cowId}`}
          name="litres"
          type="number"
          inputMode="decimal"
          step="0.1"
          min="0.1"
          max="80"
          required
          defaultValue={initialLitres != null ? String(initialLitres) : ""}
          placeholder={t("forms.milk.litresPlaceholder")}
          autoFocus
        />
      </div>
      {state.error ? <StatusAlert tone="error">{state.error}</StatusAlert> : null}
      {state.success ? <StatusAlert tone="success">{state.success}</StatusAlert> : null}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? t("common.saving") : t("forms.milk.submitSaveEntry")}
      </Button>
    </form>
  );
}

export function MilkCowBoard({
  sessionId,
  sessionOpen,
  recorded,
  pending,
  totalLitres,
  board,
}: {
  sessionId: string;
  sessionOpen: boolean;
  recorded: number;
  pending: number;
  totalLitres: number;
  board: {
    id: string;
    name: string;
    internalCode: string;
    currentTagNumber: string | null;
    entry: { litres: number } | null;
  }[];
}) {
  const t = useT();
  const [activeCowId, setActiveCowId] = useState<string | null>(
    () => board.find((c) => !c.entry)?.id ?? board[0]?.id ?? null,
  );

  const active = board.find((c) => c.id === activeCowId) ?? null;

  function selectNextMissing(savedCowId: string) {
    const idx = board.findIndex((c) => c.id === savedCowId);
    const fromHere = board.slice(idx + 1).find((c) => c.id !== savedCowId && !c.entry);
    const wrap = board.find((c) => c.id !== savedCowId && !c.entry);
    const pick = fromHere ?? wrap;
    if (pick) setActiveCowId(pick.id);
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        {t("milk.boardProgress", {
          recorded,
          total: recorded + pending,
          litres: totalLitres.toFixed(1),
        })}
      </p>

      <ul className="divide-y divide-border/50 overflow-hidden rounded-xl border border-border/60">
        {board.map((cow) => {
          const tag = cow.currentTagNumber || cow.internalCode;
          const selected = cow.id === activeCowId;
          return (
            <li key={cow.id}>
              <Button
                type="button"
                variant="ghost"
                disabled={!sessionOpen}
                onClick={() => setActiveCowId(cow.id)}
                className={`h-auto w-full justify-between gap-3 whitespace-normal rounded-none px-3 py-3 text-left font-normal ${
                  selected ? "bg-primary-soft" : ""
                } ${!sessionOpen ? "opacity-70" : ""}`}
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium">{cow.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">{tag}</span>
                </span>
                <span className="shrink-0 text-sm font-semibold tabular-nums">
                  {cow.entry ? `${cow.entry.litres.toFixed(1)} L` : t("milk.notRecorded")}
                </span>
              </Button>
            </li>
          );
        })}
      </ul>

      {sessionOpen && active ? (
        <Card className="rounded-xl border-primary/25 bg-primary-soft p-4 shadow-none">
          <MilkEntryForm
            key={active.id}
            sessionId={sessionId}
            cowId={active.id}
            cowName={active.name}
            tagLabel={active.currentTagNumber || active.internalCode}
            initialLitres={active.entry?.litres}
            onSaved={selectNextMissing}
          />
        </Card>
      ) : null}

      {!sessionOpen ? (
        <p className="text-sm text-muted-foreground">{t("milk.sessionClosedHint")}</p>
      ) : null}
    </div>
  );
}
