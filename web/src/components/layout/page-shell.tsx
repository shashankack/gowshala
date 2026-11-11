import type { ReactNode } from "react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function PageShell({
  children,
  className,
  width = "default",
}: {
  children: ReactNode;
  className?: string;
  width?: "narrow" | "default" | "wide";
}) {
  const max =
    width === "narrow" ? "max-w-lg" : width === "wide" ? "max-w-6xl" : "max-w-5xl";

  return (
    <main className={cn("app-scene relative min-w-0 px-4 py-6 text-foreground sm:px-6 sm:py-8", className)}>
      <div className={cn("relative z-10 mx-auto flex w-full min-w-0 flex-col gap-5 sm:gap-7", max)}>
        {children}
      </div>
    </main>
  );
}

export function Panel({
  children,
  className,
  strong = false,
}: {
  children: ReactNode;
  className?: string;
  strong?: boolean;
}) {
  return (
    <Card className={cn("min-w-0 overflow-x-auto py-0", strong && "border-primary/20 shadow-md", className)}>
      <CardContent className="p-4 sm:p-6">{children}</CardContent>
    </Card>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between animate-rise">
      <div className="space-y-2">
        {eyebrow ? (
          <p className="text-[0.7rem] font-bold uppercase tracking-[0.18em] text-muted-foreground">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {title}
        </h1>
        {description ? (
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? <div className="shrink-0">{actions}</div> : null}
    </div>
  );
}
