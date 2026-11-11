import { WorkerBackBar, WorkerMain } from "@/components/worker/shell";
import { ScanPanel } from "@/features/worker/scan-panel";
import { getTranslator } from "@/i18n/server";
import { requirePermissionMe } from "@/lib/api/auth";

export const dynamic = "force-dynamic";

export default async function ScanPage() {
  await requirePermissionMe("cow.read");
  const t = await getTranslator();

  return (
    <>
      <WorkerBackBar title={t("worker.scan.title")} />
      <WorkerMain>
        <ScanPanel />
      </WorkerMain>
    </>
  );
}
