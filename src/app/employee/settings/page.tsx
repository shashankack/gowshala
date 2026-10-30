import Link from "next/link";
import { redirect } from "next/navigation";

import { BackBar, WorkerMain } from "@/components/worker/shell";
import { logoutAction } from "@/features/auth/actions";
import { LanguageSettings } from "@/i18n/language-settings";
import { getTranslator } from "@/i18n/server";
import { requirePermission } from "@/server/permissions/check";

export const revalidate = 0;

const LINKS = [
  { href: "/employee/milk", key: "nav.milk" },
  { href: "/employee/finance", key: "nav.finance" },
  { href: "/employee/qr", key: "worker.settings.qrSheet" },
  { href: "/employee/history", key: "worker.history.title" },
] as const;

export default async function SettingsPage() {
  let user;
  try {
    user = await requirePermission("task_instance.read");
  } catch {
    redirect("/login");
  }
  const t = await getTranslator();

  return (
    <>
      <BackBar title={t("worker.settings.title")} />
      <WorkerMain>
        <section className="rounded-[1.4rem] bg-[#fffdf7] p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#7c8775]">{t("worker.settings.worker")}</p>
          <p className="mt-1 font-display text-2xl text-[#214b3a]">{user.displayName}</p>
        </section>
        <LanguageSettings />
        <ul className="overflow-hidden rounded-[1.4rem] bg-[#fffdf7]">
          {LINKS.map((link) => (
            <li key={link.href} className="border-b border-[#214b3a]/10 last:border-0">
              <Link href={link.href} className="flex items-center justify-between px-4 py-4 font-semibold text-[#214b3a]">
                {t(link.key)}
                <span>›</span>
              </Link>
            </li>
          ))}
        </ul>
        <section className="rounded-[1.4rem] bg-[#fffdf7] p-4 text-sm leading-relaxed text-[#5c675c]">
          <h2 className="font-semibold text-[#214b3a]">{t("worker.settings.about")}</h2>
          <p className="mt-2">{t("worker.settings.aboutBody")}</p>
        </section>
        <form action={logoutAction}>
          <button type="submit" className="h-12 w-full rounded-full bg-[#214b3a] font-semibold text-[#fffdf7]">
            {t("worker.settings.logout")}
          </button>
        </form>
      </WorkerMain>
    </>
  );
}
