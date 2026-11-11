import { headers } from "next/headers";

import { WorkerBackBar, WorkerMain } from "@/components/worker/shell";
import { QrSheet } from "@/features/worker/qr-sheet";
import { getTranslator } from "@/i18n/server";
import { requirePermissionMe } from "@/lib/api/auth";
import { apiData } from "@/lib/api/data";
import type { HerdCow } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function QrSheetPage() {
  await requirePermissionMe("cow.read");

  const t = await getTranslator();
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "";
  const proto = headerList.get("x-forwarded-proto") ?? "https";
  const origin = host ? `${proto}://${host}` : "";
  const cows = await apiData<HerdCow[]>("/api/v1/worker", { view: "herd" });

  return (
    <>
      <div className="no-print">
        <WorkerBackBar title={t("worker.qr.title")} href="/employee/settings" />
      </div>
      <WorkerMain>
        <QrSheet
          origin={origin}
          cows={cows.map((cow) => ({
            id: cow.id,
            name: cow.name,
            tag: cow.tag,
            internalCode: cow.internalCode,
          }))}
        />
      </WorkerMain>
    </>
  );
}
