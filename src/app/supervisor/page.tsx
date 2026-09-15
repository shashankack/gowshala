import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { PageHeader, PageShell, Panel } from "@/components/layout/page-shell";
import { LocaleSwitcher } from "@/i18n/locale-switcher";
import { getTranslator } from "@/i18n/server";
import { logoutAction } from "@/features/auth/actions";
import { requireRole } from "@/server/permissions/check";

export default async function SupervisorPage() {
  let user;
  try {
    user = await requireRole("SUPERVISOR");
  } catch {
    try {
      user = await requireRole("ADMIN");
    } catch {
      redirect("/login");
    }
  }

  const t = await getTranslator();

  return (
    <PageShell>
      <PageHeader
        eyebrow={t("supervisor.eyebrow")}
        title={t("supervisor.title")}
        description={t("supervisor.signedInAs", { displayName: user.displayName })}
        actions={
          <div className="flex items-center gap-2">
            <LocaleSwitcher size="sm" className="border border-border/70 rounded-full" />
            <form action={logoutAction}>
              <Button type="submit" variant="outline" size="sm">
                {t("common.logOut")}
              </Button>
            </form>
          </div>
        }
      />
      <Panel className="animate-rise-delay-1">
        <p className="text-sm leading-relaxed text-muted-foreground">{t("supervisor.placeholderBody")}</p>
      </Panel>
    </PageShell>
  );
}
