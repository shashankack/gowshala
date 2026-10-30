import { redirect } from "next/navigation";

import { BackBar, WorkerMain } from "@/components/worker/shell";
import { ScanPanel } from "@/features/worker/scan-panel";
import { getTranslator } from "@/i18n/server";
import { requirePermission } from "@/server/permissions/check";

export const revalidate = 0;

export default async function ScanPage() {
  try {
    await requirePermission("cow.read");
  } catch {
    redirect("/login");
  }
  const t = await getTranslator();

  return (
    <>
      <BackBar title={t("worker.scan.title")} />
      <WorkerMain>
        <ScanPanel />
      </WorkerMain>
    </>
  );
}
