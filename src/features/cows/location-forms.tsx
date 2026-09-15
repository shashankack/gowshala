"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createLocationAction, type FormState } from "@/app/admin/locations/actions";

const initial: FormState = {};

export function CreateLocationForm() {
  const [state, action, pending] = useActionState(createLocationAction, initial);

  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor="name">Shed / area name</Label>
        <Input id="name" name="name" required placeholder="e.g. Main cow shed" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="code">Short code (optional)</Label>
        <Input id="code" name="code" placeholder="e.g. MCS" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Note (optional)</Label>
        <Input id="description" name="description" placeholder="e.g. Near the entrance gate" />
      </div>
      {state.error ? <p className="text-sm text-destructive sm:col-span-2">{state.error}</p> : null}
      {state.success ? <p className="text-sm text-muted-foreground sm:col-span-2">{state.success}</p> : null}
      <Button type="submit" disabled={pending} className="sm:col-span-2">
        {pending ? "Saving…" : "Add location"}
      </Button>
    </form>
  );
}
