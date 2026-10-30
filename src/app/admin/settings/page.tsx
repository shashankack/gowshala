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
import { logoutAction } from "@/features/auth/actions";
import { saveMilkRateAction } from "@/features/owner/actions";
import { LanguageSettings } from "@/i18n/language-settings";
import { getTranslator } from "@/i18n/server";
import { userHasPermission } from "@/server/permissions/check";
import { requireOwnerPage } from "@/server/owner/guard";
import { getFarmSettings } from "@/server/owner/service";

export const revalidate = 0;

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
  const user = await requireOwnerPage();
  const t = await getTranslator();
  const query = searchParams ? await searchParams : {};
  const farm = await getFarmSettings();

  const farmLinks = [];
  for (const item of FARM) {
    if (await userHasPermission(user.id, item.need)) farmLinks.push(item);
  }
  const recordLinks = [];
  for (const item of RECORDS) {
    if (await userHasPermission(user.id, item.need)) recordLinks.push(item);
  }

  return (
    <>
      <OwnerBackBar title={t("owner.settings.title")} />
      <OwnerMain>
        <SettingsHero eyebrow={t("owner.tagline")} name={user.displayName} detail={farm.name} />
        <LanguageSettings />
        {query.saved ? (
          <p className="rounded-2xl bg-[#e7f0ea] px-4 py-3 text-sm font-semibold text-[#214b3a]">
            {t("owner.settings.saved")}
          </p>
        ) : null}
        {query.error?.startsWith("errors.") ? (
          <p className="rounded-2xl bg-[#fde8e4] px-4 py-3 text-sm text-[#8a2e1b]">{t(query.error)}</p>
        ) : null}
        <form action={saveMilkRateAction} className="space-y-2 rounded-[1.5rem] bg-[#fffdf7] p-4">
          <label className="block text-sm font-semibold text-[#214b3a]" htmlFor="milk-rate">
            {t("owner.settings.milkRate")}
          </label>
          <div className="flex gap-2">
            <input
              id="milk-rate"
              name="rate"
              type="number"
              min="1"
              step="0.5"
              defaultValue={farm.milkRatePerLitre}
              className="h-12 min-w-0 flex-1 rounded-2xl border border-[#214b3a]/10 bg-white px-3"
            />
            <button
              type="submit"
              className="h-12 shrink-0 rounded-full bg-[#214b3a] px-5 font-semibold text-[#fffdf7]"
            >
              {t("owner.settings.save")}
            </button>
          </div>
        </form>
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
