"use client";

import { useEffect, useState, type ReactNode } from "react";

import { isRealMobileClient } from "@/lib/utils/mobile";

export function DesktopBlockedMessage({
  reason = "The employee app only works on a real mobile phone — not desktop, and not browser device mode.",
}: {
  reason?: string;
}) {
  return (
    <main className="app-scene flex min-h-dvh items-center justify-center px-6 py-10">
      <div className="glass-panel-strong w-full max-w-md rounded-2xl p-8 text-center space-y-4">
        <p className="brand-mark font-display text-3xl font-semibold">Gowshala</p>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Phone only</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">{reason}</p>
        <p className="text-xs uppercase tracking-[0.18em] text-primary/80">Desktop access blocked</p>
      </div>
    </main>
  );
}

function DevBypassBanner() {
  return (
    <div className="sticky top-0 z-50 border-b border-primary/30 bg-primary/15 px-3 py-2 text-center text-xs font-semibold tracking-wide text-primary">
      DEV: employee mobile gate bypassed — set EMPLOYEE_UI_DEV_BYPASS=false in .dev.vars to enforce phones
    </div>
  );
}

/** Hard gate: real mobile devices only (unless server enables dev bypass). */
export function MobileOnlyGate({
  children,
  devBypass = false,
}: {
  children: ReactNode;
  devBypass?: boolean;
}) {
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
      <main className="app-scene flex min-h-dvh items-center justify-center px-6">
        <p className="text-sm text-muted-foreground">Checking device…</p>
      </main>
    );
  }

  if (!allowed) {
    return <DesktopBlockedMessage />;
  }

  return (
    <>
      {devBypass ? <DevBypassBanner /> : null}
      {children}
    </>
  );
}
