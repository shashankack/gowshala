import type { ReactNode } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function StatusScreen({
  eyebrow,
  title,
  description,
  icon,
  actions,
  className,
}: {
  eyebrow: string;
  title: string;
  description: string;
  icon: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <main className={cn("app-scene flex min-h-dvh items-center justify-center px-4 py-10", className)}>
      <section className="glass-panel-strong w-full max-w-md rounded-2xl p-6 text-center sm:p-8">
        <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-xl bg-primary-soft text-primary">
          {icon}
        </div>
        <p className="text-[0.7rem] font-bold uppercase tracking-[0.18em] text-muted-foreground">
          {eyebrow}
        </p>
        <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-foreground">
          {title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
        {actions ? <div className="mt-6 flex flex-wrap items-center justify-center gap-2">{actions}</div> : null}
      </section>
    </main>
  );
}

export function PageLoading({ label }: { label: string }) {
  return (
    <main className="app-scene flex min-h-[60dvh] items-center justify-center px-4 py-16">
      <div className="flex flex-col items-center gap-3 text-center">
        <span
          className="size-9 animate-spin rounded-full border-2 border-primary/25 border-t-primary"
          aria-hidden
        />
        <p className="text-sm font-semibold text-muted-foreground">{label}</p>
      </div>
    </main>
  );
}

export function HomeLink({ label }: { label: string }) {
  return (
    <Button asChild>
      <Link href="/">{label}</Link>
    </Button>
  );
}
