import {
  IconAudit,
  IconChart,
  IconCow,
  IconMilk,
  IconPeople,
  IconRupee,
  IconShed,
  IconTasks,
} from "@/components/icons";
import { OwnerBackBar, OwnerMain } from "@/components/owner/shell";
import {
  SettingsGrid,
  SettingsHero,
  SettingsLogout,
  SettingsNote,
  SettingsSection,
  SettingsTile,
} from "@/components/settings/menu";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusAlert } from "@/components/ui/status-alert";
import { logoutAction } from "@/features/auth/actions";
import { saveMilkRateAction } from "@/features/owner/actions";
import { LanguageSettings } from "@/i18n/language-settings";
import { getTranslator } from "@/i18n/server";
import { hasPermission, requireOwnerMe } from "@/lib/api/auth";
import { apiData } from "@/lib/api/data";

export const dynamic = "force-dynamic";

const FARM = [
  { href: "/admin/tasks", key: "nav.tasks", need: "task_template.read", icon: IconTasks },
  { href: "/admin/employees", key: "nav.employees", need: "settings.manage", icon: IconPeople },
  { href: "/admin/cows", key: "nav.cows", need: "cow.create", icon: IconCow },
  { href: "/admin/locations", key: "nav.locations", need: "settings.manage", icon: IconShed },
] as const;

const RECORDS = [
  { href: "/admin/milk", key: "nav.milk", need: "milk.read", icon: IconMilk },
  { href: "/admin/finance", key: "nav.finance", need: "expense.read", icon: IconRupee },
  { href: "/admin/reports", key: "nav.reports", need: "report.read", icon: IconChart },
  { href: "/admin/audit", key: "nav.audit", need: "audit.read", icon: IconAudit },
] as const;

export default async function OwnerSettingsPage({
  searchParams,
}: {
  searchParams?: Promise<{ saved?: string; error?: string }>;
}) {
  const me = await requireOwnerMe();
  const t = await getTranslator();
  const query = searchParams ? await searchParams : {};
  const farm = await apiData<{ name: string; milkRatePerLitre: number }>("/api/v1/owner", {
    view: "settings",
  });

  const farmLinks = [];
  for (const item of FARM) {
    if (hasPermission(me, item.need)) farmLinks.push(item);
  }
  const recordLinks = [];
  for (const item of RECORDS) {
    if (hasPermission(me, item.need)) recordLinks.push(item);
  }

  return (
    <>
      <OwnerBackBar title={t("owner.settings.title")} />
      <OwnerMain>
        <SettingsHero eyebrow={t("owner.tagline")} name={me.user.displayName} detail={farm.name} />
        <LanguageSettings />
        {query.saved ? <StatusAlert tone="success">{t("owner.settings.saved")}</StatusAlert> : null}
        {query.error?.startsWith("errors.") ? (
          <StatusAlert tone="error">{t(query.error)}</StatusAlert>
        ) : null}
        <Card className="p-4">
          <form action={saveMilkRateAction} className="space-y-2">
            <Label htmlFor="milk-rate" className="text-primary">
              {t("owner.settings.milkRate")}
            </Label>
            <div className="flex gap-2">
              <Input
                id="milk-rate"
                name="rate"
                type="number"
                min="1"
                step="0.5"
                defaultValue={farm.milkRatePerLitre}
                className="min-w-0 flex-1"
              />
              <Button type="submit" className="shrink-0">
                {t("owner.settings.save")}
              </Button>
            </div>
          </form>
        </Card>
        {farmLinks.length ? (
          <SettingsSection title={t("nav.operations")}>
            <SettingsGrid>
              {farmLinks.map((link) => (
                <SettingsTile key={link.href} href={link.href} icon={link.icon} label={t(link.key)} />
              ))}
            </SettingsGrid>
          </SettingsSection>
        ) : null}
        {recordLinks.length ? (
          <SettingsSection title={t("nav.more")}>
            <SettingsGrid>
              {recordLinks.map((link) => (
                <SettingsTile key={link.href} href={link.href} icon={link.icon} label={t(link.key)} />
              ))}
            </SettingsGrid>
          </SettingsSection>
        ) : null}
        <SettingsNote title={t("owner.settings.about")} body={t("owner.settings.aboutText")} />
        <SettingsLogout action={logoutAction} label={t("common.logOut")} />
      </OwnerMain>
    </>
  );
}
