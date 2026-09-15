"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { createEmployeeAction, type FormState } from "@/features/employees/actions";

const initial: FormState = {};

export function CreateEmployeeForm() {
  const [state, action, pending] = useActionState(createEmployeeAction, initial);

  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-2">
        <Label htmlFor="employeeCode">Staff code</Label>
        <Input
          id="employeeCode"
          name="employeeCode"
          required
          placeholder="e.g. EMP002"
          autoComplete="off"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="displayName">Full name</Label>
        <Input
          id="displayName"
          name="displayName"
          required
          placeholder="e.g. Ramesh Kumar"
          autoComplete="name"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="phone">Phone (optional)</Label>
        <Input
          id="phone"
          name="phone"
          type="tel"
          inputMode="numeric"
          placeholder="e.g. 9876543210"
          autoComplete="tel"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="team">Team (optional)</Label>
        <Input id="team" name="team" placeholder="e.g. Morning milking" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="pin">Login PIN</Label>
        <Input
          id="pin"
          name="pin"
          required
          pattern="\d{4,6}"
          minLength={4}
          maxLength={6}
          inputMode="numeric"
          placeholder="e.g. 123456"
          autoComplete="new-password"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="role">Role</Label>
        <Select id="role" name="role" defaultValue="EMPLOYEE">
          <option value="EMPLOYEE">Employee — phone app</option>
          <option value="SUPERVISOR">Supervisor — oversee work</option>
        </Select>
      </div>
      {state.error ? <p className="text-sm text-destructive sm:col-span-2">{state.error}</p> : null}
      {state.success ? <p className="text-sm text-muted-foreground sm:col-span-2">{state.success}</p> : null}
      <Button type="submit" disabled={pending} className="sm:col-span-2">
        {pending ? "Saving…" : "Add employee"}
      </Button>
    </form>
  );
}
