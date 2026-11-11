import Link from "next/link";

import { OwnerBackBar, OwnerMain } from "@/components/owner/shell";
import { farmTimeLabel } from "@/features/worker/format";
import { getTranslator } from "@/i18n/server";
import { requireOwnerMe } from "@/lib/api/auth";
import { apiData } from "@/lib/api/data";
import type { OwnerDashboard } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function ActivityPage() {
  await requireOwnerMe();
  const t = await getTranslator();
  const data = await apiData<OwnerDashboard>("/api/v1/owner", { view: "dashboard" });

  return (
    <>
      <OwnerBackBar title={t("owner.activity.title")} />
      <OwnerMain>
        {data.activity.length === 0 ? (
          <p className="rounded-2xl bg-[#fffdf7] px-4 py-6 text-sm text-[#5c675c]">{t("owner.activity.empty")}</p>
        ) : (
          <ul className="space-y-2">
            {data.activity.map((item) => (
              <li key={item.id}>
                <Link href={item.href} className="block rounded-[1.3rem] bg-[#fffdf7] px-4 py-3">
                  <p className="text-xs text-[#7c8775]">{farmTimeLabel(item.at)}</p>
                  <p className="font-semibold text-[#214b3a]">{item.title}</p>
                  <p className="text-sm text-[#5c675c]">{item.subtitle}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </OwnerMain>
    </>
  );
}
