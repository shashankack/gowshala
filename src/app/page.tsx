import Link from "next/link";

import { Button } from "@/components/ui/button";
import { PageShell, Panel } from "@/components/layout/page-shell";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { getSessionUser } from "@/server/auth/session";

export const revalidate = 0;

export default async function Home() {
  const user = await getSessionUser();

  return (
    <PageShell>
      <div className="flex justify-end">
        <ThemeToggle size="sm" className="glass-panel rounded-full" />
      </div>
      <Panel strong className="animate-rise">
        <div className="space-y-8">
          <div className="space-y-4">
            <p className="brand-mark font-display text-5xl font-semibold tracking-tight sm:text-6xl md:text-7xl">
              Gowshala
            </p>
            <h1 className="max-w-2xl font-display text-2xl font-semibold leading-snug text-foreground sm:text-3xl">
              Farm operations, tracked with clarity.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              {user
                ? `Welcome back, ${user.displayName}.`
                : "Tasks, milk, proof, and approvals — built for daily farm work."}
            </p>
          </div>

          <nav className="flex flex-wrap gap-3 animate-rise-delay-1">
            {user ? (
              <>
                <Button asChild size="lg">
                  <Link href="/admin">Admin</Link>
                </Button>
                <span className="contents md:hidden">
                  <Button asChild variant="secondary" size="lg">
                    <Link href="/employee/today">Employee Today</Link>
                  </Button>
                </span>
              </>
            ) : (
              <Button asChild size="lg">
                <Link href="/login">Sign in</Link>
              </Button>
            )}
            <Button asChild variant="outline" size="lg">
              <Link href="/api/health">Health</Link>
            </Button>
          </nav>
        </div>
      </Panel>
    </PageShell>
  );
}
