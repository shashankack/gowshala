"use client";

import { useEffect, useState } from "react";

import { EmployeeLoginForm } from "@/features/auth/login-forms";
import { isRealMobileClient } from "@/lib/utils/mobile";

export function EmployeeLoginSection({ devBypass = false }: { devBypass?: boolean }) {
  const [allowed, setAllowed] = useState<boolean | null>(devBypass ? true : null);

  useEffect(() => {
    if (devBypass) {
      setAllowed(true);
      return;
    }
    setAllowed(isRealMobileClient());
  }, [devBypass]);

  if (allowed === null) {
    return (
      <div className="border-t border-border/70 pt-8">
        <p className="text-sm text-muted-foreground">Checking device…</p>
      </div>
    );
  }

  if (!allowed) {
    return (
      <div className="border-t border-border/70 pt-8 space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary/80">Employee</p>
        <h2 className="font-display text-xl font-semibold">Phone required</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Employee sign-in only works on a real mobile phone — not desktop, and not browser device
          mode.
        </p>
      </div>
    );
  }

  return (
    <div className="border-t border-border/70 pt-8 space-y-4">
      {devBypass ? (
        <p className="rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-xs font-semibold text-primary">
          DEV bypass on — employee login allowed on desktop
        </p>
      ) : null}
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary/80">Employee</p>
        <h2 className="font-display text-xl font-semibold">PIN access</h2>
      </div>
      <EmployeeLoginForm />
    </div>
  );
}
