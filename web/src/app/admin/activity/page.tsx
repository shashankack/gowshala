import Link from "next/link";

import { OwnerBackBar, OwnerMain } from "@/components/owner/shell";
import { Card } from "@/components/ui/card";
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
          <Card className="px-4 py-6">
            <p className="text-sm text-muted-foreground">{t("owner.activity.empty")}</p>
          </Card>
        ) : (
          <ul className="space-y-2">
            {data.activity.map((item) => (
              <li key={item.id}>
                <Link href={item.href} className="block">
                  <Card className="gap-0 px-4 py-3 transition-colors hover:bg-secondary">
                    <p className="text-xs text-muted-foreground">{farmTimeLabel(item.at)}</p>
                    <p className="font-semibold text-primary">{item.title}</p>
                    <p className="text-sm text-muted-foreground">{item.subtitle}</p>
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </OwnerMain>
    </>
  );
}
