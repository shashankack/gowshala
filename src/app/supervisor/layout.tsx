import Link from "next/link";

import { Button } from "@/components/ui/button";
import { getTranslator } from "@/i18n/server";
import { getSessionUser } from "@/server/auth/session";
import { getUserRoles } from "@/server/permissions/check";

export default async function SupervisorLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  const roles = user ? await getUserRoles(user.id) : [];
  const isAdmin = roles.includes("ADMIN");
  const t = await getTranslator();

  return (
    <div className="supervisor-shell [&_main.app-scene]:md:pt-4">
      {isAdmin ? (
        <div className="sticky top-0 z-40 border-b border-border/60 bg-background/80 px-4 py-2 backdrop-blur-md sm:px-6">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              {t("supervisor.eyebrow")}
            </p>
            <Button asChild size="sm" variant="outline">
              <Link href="/admin">{t("supervisor.backToAdmin")}</Link>
            </Button>
          </div>
        </div>
      ) : null}
      {children}
    </div>
  );
}
