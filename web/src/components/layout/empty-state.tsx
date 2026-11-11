import type { ReactNode } from "react";

import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/** Soft empty placeholder title + one clear next step. */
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
    <Card
      className={cn(
        "gap-0 rounded-2xl border-dashed bg-card/70 px-4 py-8 text-center shadow-none sm:px-6",
        className,
      )}
    >
      <p className="font-display text-base font-semibold text-foreground">{title}</p>
      {hint ? (
        <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">{hint}</p>
      ) : null}
      {children ? <div className="mt-4">{children}</div> : null}
    </Card>
  );
}
