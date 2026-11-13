"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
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
import { cn } from "@/lib/utils";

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

const QUICK_LITRES = [5, 6, 7, 8, 9, 10];

type MilkCow = {
  id: string;
  name: string;
  internalCode: string;
  currentTagNumber: string | null;
  lactationStatus?: string | null;
  entry: { litres: number } | null;
};

function milkingCows(board: MilkCow[]) {
  const lactating = board.filter((cow) => cow.lactationStatus === "LACTATING");
  return lactating.length > 0 ? lactating : board;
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
  const [litres, setLitres] = useState(initialLitres != null ? String(initialLitres) : "");

  useEffect(() => {
    if (state.success) {
      router.refresh();
      onSaved?.(cowId);
    }
  }, [state.success, onSaved, cowId, router]);

  function bump(delta: number) {
    const current = Number(litres);
    const base = Number.isFinite(current) ? current : 0;
    const next = Math.round((base + delta) * 10) / 10;
    if (next < 0.1 || next > 80) return;
    setLitres(String(next));
  }

  const chosen = Number(litres);

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="sessionId" value={sessionId} />
      <input type="hidden" name="cowId" value={cowId} />
      <div>
        <p className="font-display text-2xl font-semibold leading-none">{cowName}</p>
        <p className="mt-1 text-sm text-muted-foreground">{tagLabel}</p>
      </div>
      <div className="relative">
        <Label htmlFor={`litres-${cowId}`} className="sr-only">
          {t("forms.milk.litresLabel")}
        </Label>
        <Input
          id={`litres-${cowId}`}
          name="litres"
          type="number"
          inputMode="decimal"
          step="0.1"
          min="0.1"
          max="80"
          required
          value={litres}
          onChange={(event) => setLitres(event.target.value)}
          placeholder="0.0"
          autoFocus
          className="h-20 rounded-2xl pr-12 text-center font-display text-5xl font-semibold tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        />
        <span className="pointer-events-none absolute inset-y-0 right-4 grid place-items-center text-lg font-semibold text-muted-foreground">
          L
        </span>
      </div>
      <div className="grid grid-cols-6 gap-1.5">
        {QUICK_LITRES.map((amount) => (
          <button
            key={amount}
            type="button"
            disabled={pending}
            onClick={() => setLitres(String(amount))}
            className={cn(
              "h-11 rounded-xl text-base font-semibold tabular-nums ring-1 transition-colors disabled:opacity-50",
              chosen === amount
                ? "bg-accent text-accent-foreground ring-accent"
                : "bg-secondary text-secondary-foreground ring-transparent",
            )}
          >
            {amount}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          disabled={pending}
          onClick={() => bump(-0.5)}
          className="h-11 rounded-xl bg-secondary text-base font-semibold tabular-nums text-secondary-foreground disabled:opacity-50"
        >
          −0.5
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => bump(0.5)}
          className="h-11 rounded-xl bg-secondary text-base font-semibold tabular-nums text-secondary-foreground disabled:opacity-50"
        >
          +0.5
        </button>
      </div>
      {state.error ? <StatusAlert tone="error">{state.error}</StatusAlert> : null}
      {state.success ? <StatusAlert tone="success">{state.success}</StatusAlert> : null}
      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending ? t("common.saving") : t("forms.milk.submitSaveEntry")}
      </Button>
    </form>
  );
}

export function MilkCowBoard({
  sessionId,
  sessionOpen,
  board,
}: {
  sessionId: string;
  sessionOpen: boolean;
  board: MilkCow[];
}) {
  const t = useT();
  const cows = milkingCows(board);
  const selectedRef = useRef<HTMLButtonElement>(null);
  const [activeCowId, setActiveCowId] = useState<string | null>(
    () => cows.find((cow) => !cow.entry)?.id ?? cows[0]?.id ?? null,
  );

  const active = cows.find((cow) => cow.id === activeCowId) ?? cows[0] ?? null;
  const recorded = cows.filter((cow) => cow.entry).length;
  const totalLitres = cows.reduce((sum, cow) => sum + (cow.entry?.litres ?? 0), 0);
  const progress = cows.length === 0 ? 0 : Math.round((recorded / cows.length) * 100);

  useEffect(() => {
    selectedRef.current?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [activeCowId]);

  function selectNextMissing(savedCowId: string) {
    const idx = cows.findIndex((cow) => cow.id === savedCowId);
    const fromHere = cows.slice(idx + 1).find((cow) => cow.id !== savedCowId && !cow.entry);
    const wrap = cows.find((cow) => cow.id !== savedCowId && !cow.entry);
    const pick = fromHere ?? wrap;
    if (pick) setActiveCowId(pick.id);
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <p className="text-sm font-medium text-muted-foreground">
          {t("milk.boardProgress", {
            recorded,
            total: cows.length,
            litres: totalLitres.toFixed(1),
          })}
        </p>
        <div className="h-2 overflow-hidden rounded-full bg-secondary">
          <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <div className="no-scrollbar flex gap-2 overflow-x-auto">
        {cows.map((cow) => {
          const selected = cow.id === active?.id;
          const tag = cow.currentTagNumber || cow.internalCode;
          return (
            <button
              key={cow.id}
              ref={selected ? selectedRef : undefined}
              type="button"
              disabled={!sessionOpen}
              onClick={() => setActiveCowId(cow.id)}
              className={cn(
                "flex w-28 shrink-0 flex-col items-start rounded-2xl px-3 py-2.5 text-left ring-1 disabled:opacity-70",
                selected
                  ? "bg-primary text-primary-foreground ring-primary"
                  : "bg-card text-foreground ring-foreground/10",
              )}
            >
              <span className="w-full truncate text-sm font-semibold">{cow.name}</span>
              <span
                className={cn(
                  "mt-0.5 text-xs tabular-nums",
                  selected ? "text-primary-foreground/80" : "text-muted-foreground",
                )}
              >
                {cow.entry ? `${cow.entry.litres.toFixed(1)} L` : tag}
              </span>
            </button>
          );
        })}
      </div>

      {sessionOpen && active ? (
        <div className="rounded-[1.4rem] bg-card p-4 shadow-[0_18px_40px_-28px_hsl(153_28%_12%/0.45)] ring-1 ring-foreground/10">
          <MilkEntryForm
            key={active.id}
            sessionId={sessionId}
            cowId={active.id}
            cowName={active.name}
            tagLabel={active.currentTagNumber || active.internalCode}
            initialLitres={active.entry?.litres}
            onSaved={selectNextMissing}
          />
        </div>
      ) : null}

      {!sessionOpen ? (
        <p className="text-sm text-muted-foreground">{t("milk.sessionClosedHint")}</p>
      ) : null}
    </div>
  );
}
