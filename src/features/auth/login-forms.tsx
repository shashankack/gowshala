"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  adminLoginAction,
  employeeLoginAction,
  type AuthActionState,
} from "@/features/auth/actions";

const initialState: AuthActionState = {};

export function AdminLoginForm() {
  const [state, action, pending] = useActionState(adminLoginAction, initialState);

  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="space-y-2">
        <Label htmlFor="admin-email">Email</Label>
        <Input
          id="admin-email"
          name="email"
          type="email"
          autoComplete="username"
          required
          placeholder="e.g. admin@gowshala.local"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="admin-password">Password</Label>
        <Input
          id="admin-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          minLength={8}
          placeholder="At least 8 characters"
        />
      </div>
      {state.error ? <p className="text-sm text-destructive">{state.error}</p> : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Signing in…" : "Sign in as Admin"}
      </Button>
    </form>
  );
}

export function EmployeeLoginForm() {
  const [state, action, pending] = useActionState(employeeLoginAction, initialState);

  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="space-y-2">
        <Label htmlFor="employee-id">Your code or phone</Label>
        <Input
          id="employee-id"
          name="identifier"
          autoComplete="username"
          required
          placeholder="e.g. EMP001 or 9876543210"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="employee-pin">PIN</Label>
        <Input
          id="employee-pin"
          name="pin"
          type="password"
          inputMode="numeric"
          autoComplete="current-password"
          required
          pattern="\d{4,6}"
          minLength={4}
          maxLength={6}
          placeholder="4–6 digit PIN"
        />
      </div>
      {state.error ? <p className="text-sm text-destructive">{state.error}</p> : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Signing in…" : "Sign in as Employee"}
      </Button>
    </form>
  );
}
