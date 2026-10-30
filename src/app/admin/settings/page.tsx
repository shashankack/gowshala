import Link from "next/link";

import { OwnerBackBar, OwnerMain } from "@/components/owner/shell";
import { logoutAction } from "@/features/auth/actions";
import { saveMilkRateAction } from "@/features/owner/actions";
import { LanguageSettings } from "@/i18n/language-settings";
import { getTranslator } from "@/i18n/server";
import { userHasPermission } from "@/server/permissions/check";
import { requireOwnerPage } from "@/server/owner/guard";
import { getFarmSettings } from "@/server/owner/service";

export const revalidate = 0;

const SETUP = [
  { href: "/admin/tasks", key: "nav.tasks", need: "task_template.read" },
  { href: "/admin/employees", key: "nav.employees", need: "settings.manage" },
  { href: "/admin/cows", key: "nav.cows", need: "cow.create" },
  { href: "/admin/locations", key: "nav.locations", need: "settings.manage" },
  { href: "/admin/milk", key: "nav.milk", need: "milk.read" },
  { href: "/admin/finance", key: "nav.finance", need: "expense.read" },
  { href: "/admin/reports", key: "nav.reports", need: "report.read" },
  { href: "/admin/audit", key: "nav.audit", need: "audit.read" },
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
  const links = [];
  for (const item of SETUP) {
    if (await userHasPermission(user.id, item.need)) links.push(item);
  }

  return (
    <>
      <OwnerBackBar title={t("owner.settings.title")} />
      <OwnerMain>
        <section className="rounded-[1.4rem] bg-[#fffdf7] p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#7c8775]">{t("owner.tagline")}</p>
          <p className="mt-1 font-display text-2xl text-[#214b3a]">{user.displayName}</p>
          <p className="text-sm text-[#5c675c]">{farm.name}</p>
        </section>
        <LanguageSettings />
        {query.saved ? (
          <p className="rounded-2xl bg-[#e7f0ea] px-4 py-3 text-sm font-semibold text-[#214b3a]">{t("owner.settings.saved")}</p>
        ) : null}
        {query.error?.startsWith("errors.") ? (
          <p className="rounded-2xl bg-[#fde8e4] px-4 py-3 text-sm text-[#8a2e1b]">{t(query.error)}</p>
        ) : null}
        <form action={saveMilkRateAction} className="space-y-2 rounded-[1.4rem] bg-[#fffdf7] p-4">
          <label className="block text-sm font-semibold text-[#214b3a]" htmlFor="milk-rate">
            {t("owner.settings.milkRate")}
          </label>
          <input
            id="milk-rate"
            name="rate"
            type="number"
            min="1"
            step="0.5"
            defaultValue={farm.milkRatePerLitre}
            className="h-12 w-full rounded-2xl border border-[#214b3a]/10 px-3"
          />
          <button type="submit" className="h-11 w-full rounded-full bg-[#214b3a] font-semibold text-[#fffdf7]">
            {t("owner.settings.save")}
          </button>
        </form>
        <ul className="overflow-hidden rounded-[1.4rem] bg-[#fffdf7]">
          {links.map((link) => (
            <li key={link.href} className="border-b border-[#214b3a]/10 last:border-0">
              <Link href={link.href} className="flex items-center justify-between px-4 py-4 font-semibold text-[#214b3a]">
                {t(link.key)}
                <span>›</span>
              </Link>
            </li>
          ))}
        </ul>
        <section className="rounded-[1.4rem] bg-[#fffdf7] p-4 text-sm leading-relaxed text-[#5c675c]">
          <h2 className="font-semibold text-[#214b3a]">{t("owner.settings.about")}</h2>
          <p className="mt-2">{t("owner.settings.aboutText")}</p>
        </section>
        <form action={logoutAction}>
          <button type="submit" className="h-12 w-full rounded-full bg-[#214b3a] font-semibold text-[#fffdf7]">
            {t("common.logOut")}
          </button>
        </form>
      </OwnerMain>
    </>
  );
}
