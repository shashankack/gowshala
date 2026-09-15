"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createEmployeeAction, type FormState } from "@/features/employees/actions";

const initial: FormState = {};

export function CreateEmployeeForm() {
  const [state, action, pending] = useActionState(createEmployeeAction, initial);

  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-2">
        <Label htmlFor="employeeCode">Employee code</Label>
        <Input id="employeeCode" name="employeeCode" required placeholder="EMP002" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="displayName">Name</Label>
        <Input id="displayName" name="displayName" required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="phone">Phone</Label>
        <Input id="phone" name="phone" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="team">Team</Label>
        <Input id="team" name="team" placeholder="Milking" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="pin">PIN (4–6 digits)</Label>
        <Input id="pin" name="pin" required pattern="\d{4,6}" minLength={4} maxLength={6} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="role">Role</Label>
        <select
          id="role"
          name="role"
          defaultValue="EMPLOYEE"
          className="flex h-11 w-full rounded-xl border border-border/80 bg-secondary/50 px-3.5 text-sm text-foreground"
        >
          <option value="EMPLOYEE">Employee</option>
          <option value="SUPERVISOR">Supervisor</option>
        </select>
      </div>
      {state.error ? <p className="text-sm text-destructive sm:col-span-2">{state.error}</p> : null}
      {state.success ? <p className="text-sm text-muted-foreground sm:col-span-2">{state.success}</p> : null}
      <Button type="submit" disabled={pending} className="sm:col-span-2">
        {pending ? "Saving…" : "Add employee"}
      </Button>
    </form>
  );
}
