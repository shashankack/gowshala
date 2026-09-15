"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  changeTagAction,
  createCowAction,
  createGroupAction,
  type FormState,
} from "@/features/cows/actions";

const initial: FormState = {};

export function CreateCowForm({
  locations,
  groups,
}: {
  locations: { id: string; name: string }[];
  groups: { id: string; name: string }[];
}) {
  const [state, action, pending] = useActionState(createCowAction, initial);

  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-2">
        <Label htmlFor="internalCode">Internal code</Label>
        <Input id="internalCode" name="internalCode" required placeholder="COW-0001" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="name">Name</Label>
        <Input id="name" name="name" required placeholder="Gauri" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="tagNumber">Tag number</Label>
        <Input id="tagNumber" name="tagNumber" placeholder="438721" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="breed">Breed</Label>
        <Input id="breed" name="breed" placeholder="Gir" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="gender">Gender</Label>
        <select
          id="gender"
          name="gender"
          defaultValue="FEMALE"
          className="flex h-11 w-full rounded-xl border border-border/80 bg-secondary/50 px-3.5 text-sm text-foreground"
        >
          <option value="FEMALE">Female</option>
          <option value="MALE">Male</option>
        </select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="locationId">Location</Label>
        <select
          id="locationId"
          name="locationId"
          className="flex h-11 w-full rounded-xl border border-border/80 bg-secondary/50 px-3.5 text-sm text-foreground"
          defaultValue=""
        >
          <option value="">—</option>
          {locations.map((loc) => (
            <option key={loc.id} value={loc.id}>
              {loc.name}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="groupId">Group</Label>
        <select
          id="groupId"
          name="groupId"
          className="flex h-11 w-full rounded-xl border border-border/80 bg-secondary/50 px-3.5 text-sm text-foreground"
          defaultValue=""
        >
          <option value="">—</option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="lactationStatus">Lactation</Label>
        <select
          id="lactationStatus"
          name="lactationStatus"
          className="flex h-11 w-full rounded-xl border border-border/80 bg-secondary/50 px-3.5 text-sm text-foreground"
          defaultValue=""
        >
          <option value="">—</option>
          <option value="LACTATING">Lactating</option>
          <option value="DRY">Dry</option>
          <option value="HEIFER">Heifer</option>
        </select>
      </div>
      {state.error ? <p className="text-sm text-destructive sm:col-span-2">{state.error}</p> : null}
      {state.success ? <p className="text-sm text-muted-foreground sm:col-span-2">{state.success}</p> : null}
      <Button type="submit" disabled={pending} className="sm:col-span-2">
        {pending ? "Saving…" : "Add cow"}
      </Button>
    </form>
  );
}

export function ChangeTagForm({ cowId, currentTag }: { cowId: string; currentTag: string | null }) {
  const [state, action, pending] = useActionState(changeTagAction, initial);

  return (
    <form action={action} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="cowId" value={cowId} />
      <div className="space-y-1">
        <Label htmlFor={`tag-${cowId}`}>New tag (was {currentTag ?? "none"})</Label>
        <Input id={`tag-${cowId}`} name="tagNumber" required className="w-36" />
      </div>
      <Button type="submit" size="sm" disabled={pending} variant="outline">
        Replace tag
      </Button>
      {state.error ? <p className="w-full text-sm text-destructive">{state.error}</p> : null}
      {state.success ? <p className="w-full text-sm text-muted-foreground">{state.success}</p> : null}
    </form>
  );
}

export function CreateGroupForm() {
  const [state, action, pending] = useActionState(createGroupAction, initial);

  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-2">
        <Label htmlFor="group-name">Group name</Label>
        <Input id="group-name" name="name" required placeholder="Lactating" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="group-code">Code</Label>
        <Input id="group-code" name="code" placeholder="LACT" />
      </div>
      {state.error ? <p className="text-sm text-destructive sm:col-span-2">{state.error}</p> : null}
      {state.success ? <p className="text-sm text-muted-foreground sm:col-span-2">{state.success}</p> : null}
      <Button type="submit" disabled={pending} className="sm:col-span-2">
        {pending ? "Saving…" : "Add group"}
      </Button>
    </form>
  );
}
