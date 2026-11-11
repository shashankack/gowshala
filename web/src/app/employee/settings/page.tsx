import { IconHistory, IconMilk, IconQr, IconRupee } from "@/components/icons";

import {
  SettingsGrid,
  SettingsHero,
  SettingsLogout,
  SettingsNote,
  SettingsSection,
  SettingsTile,
} from "@/components/settings/menu";
import { WorkerBackBar, WorkerMain } from "@/components/worker/shell";
import { logoutAction } from "@/features/auth/actions";
import { LanguageSettings } from "@/i18n/language-settings";
import { getTranslator } from "@/i18n/server";
import { requirePermissionMe } from "@/lib/api/auth";

export const dynamic = "force-dynamic";

const LINKS = [
  { href: "/employee/milk", key: "nav.milk", icon: IconMilk },
  { href: "/employee/finance", key: "nav.finance", icon: IconRupee },
  { href: "/employee/qr", key: "worker.settings.qrSheet", icon: IconQr },
  { href: "/employee/history", key: "worker.history.title", icon: IconHistory },
] as const;

export default async function SettingsPage() {
  const me = await requirePermissionMe("task_instance.read");
  const t = await getTranslator();

  return (
    <>
      <WorkerBackBar title={t("worker.settings.title")} />
      <WorkerMain>
        <SettingsHero eyebrow={t("worker.settings.worker")} name={me.user.displayName} />
        <LanguageSettings />
        <SettingsSection>
          <SettingsGrid>
            {LINKS.map((link) => (
              <SettingsTile key={link.href} href={link.href} icon={link.icon} label={t(link.key)} />
            ))}
          </SettingsGrid>
        </SettingsSection>
        <SettingsNote title={t("worker.settings.about")} body={t("worker.settings.aboutBody")} />
        <SettingsLogout action={logoutAction} label={t("worker.settings.logout")} />
      </WorkerMain>
    </>
  );
}
