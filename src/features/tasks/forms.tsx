"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  createCategoryAction,
  createTemplateAction,
  type FormState,
} from "@/features/tasks/actions";

const initial: FormState = {};

export function CreateCategoryForm() {
  const [state, action, pending] = useActionState(createCategoryAction, initial);

  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-2">
        <Label htmlFor="cat-name">Category name</Label>
        <Input id="cat-name" name="name" required placeholder="e.g. Milking" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="cat-code">Short code</Label>
        <Input id="cat-code" name="code" required placeholder="e.g. MILKING" />
      </div>
      {state.error ? <p className="text-sm text-destructive sm:col-span-2">{state.error}</p> : null}
      {state.success ? <p className="text-sm text-muted-foreground sm:col-span-2">{state.success}</p> : null}
      <Button type="submit" disabled={pending} className="sm:col-span-2">
        {pending ? "Saving…" : "Add category"}
      </Button>
    </form>
  );
}

export function CreateTemplateForm({
  categories,
  employees,
}: {
  categories: { id: string; name: string }[];
  employees: { userId: string; displayName: string; employeeCode: string }[];
}) {
  const [state, action, pending] = useActionState(createTemplateAction, initial);

  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor="tpl-name">What should staff do?</Label>
        <Input id="tpl-name" name="name" required placeholder="e.g. Morning feed — shed A" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="categoryId">Category</Label>
        <Select id="categoryId" name="categoryId" required defaultValue="">
          <option value="" disabled>
            Pick a category…
          </option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="assigneeId">Who does it?</Label>
        <Select id="assigneeId" name="assigneeId" required defaultValue="">
          <option value="" disabled>
            Pick a staff member…
          </option>
          {employees.map((e) => (
            <option key={e.userId} value={e.userId}>
              {e.employeeCode} · {e.displayName}
            </option>
          ))}
        </Select>
      </div>
      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor="instructions">How to do it (optional)</Label>
        <Input
          id="instructions"
          name="instructions"
          placeholder="e.g. Feed all lactating cows, check water trough"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="scheduleType">How often?</Label>
        <Select id="scheduleType" name="scheduleType" defaultValue="DAILY">
          <option value="DAILY">Every day</option>
          <option value="EVERY_N_DAYS">Every few days</option>
          <option value="WEEKDAYS">Certain weekdays</option>
          <option value="ONE_TIME">One time only</option>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="proofType">Proof needed?</Label>
        <Select id="proofType" name="proofType" defaultValue="NONE">
          <option value="NONE">No proof</option>
          <option value="VIDEO">Live video (coming soon)</option>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="windowStart">Start time (IST)</Label>
        <Input id="windowStart" name="windowStart" type="time" required defaultValue="07:00" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="windowEnd">End time (IST)</Label>
        <Input id="windowEnd" name="windowEnd" type="time" required defaultValue="08:00" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="intervalDays">If “every few days”</Label>
        <Input
          id="intervalDays"
          name="intervalDays"
          type="number"
          min={1}
          placeholder="e.g. 2 = every 2 days"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="weekdays">If “certain weekdays”</Label>
        <Input id="weekdays" name="weekdays" placeholder="e.g. 1,3,5 (Mon, Wed, Fri)" />
      </div>
      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor="graceMinutes">Extra minutes after end time</Label>
        <Input
          id="graceMinutes"
          name="graceMinutes"
          type="number"
          min={0}
          defaultValue={15}
          placeholder="e.g. 15"
        />
      </div>
      {state.error ? <p className="text-sm text-destructive sm:col-span-2">{state.error}</p> : null}
      {state.success ? <p className="text-sm text-muted-foreground sm:col-span-2">{state.success}</p> : null}
      <Button type="submit" disabled={pending} className="sm:col-span-2">
        {pending ? "Saving…" : "Create template"}
      </Button>
    </form>
  );
}
