import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** Soft empty placeholder — title + one clear next step. */
export function EmptyState({
  title,
  hint,
  className,
  children,
}: {
  title: string;
  hint?: string;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border border-dashed border-border/70 bg-secondary/20 px-4 py-8 text-center sm:px-6",
        className,
      )}
    >
      <p className="font-display text-base font-semibold text-foreground">{title}</p>
      {hint ? (
        <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">{hint}</p>
      ) : null}
      {children ? <div className="mt-4">{children}</div> : null}
    </div>
  );
}
