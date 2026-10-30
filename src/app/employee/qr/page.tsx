import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { BackBar, WorkerMain } from "@/components/worker/shell";
import { QrSheet } from "@/features/worker/qr-sheet";
import { getTranslator } from "@/i18n/server";
import { requirePermission } from "@/server/permissions/check";
import { listHerd } from "@/server/worker/service";

export const revalidate = 0;

export default async function QrSheetPage() {
  try {
    await requirePermission("cow.read");
  } catch {
    redirect("/login");
  }

  const t = await getTranslator();
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "";
  const proto = headerList.get("x-forwarded-proto") ?? "https";
  const origin = host ? `${proto}://${host}` : "";
  const cows = await listHerd();

  return (
    <>
      <div className="no-print">
        <BackBar title={t("worker.qr.title")} href="/employee/settings" />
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
