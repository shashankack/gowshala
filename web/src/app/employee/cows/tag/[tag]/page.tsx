import { redirect } from "next/navigation";

import { WorkerBackBar, WorkerMain } from "@/components/worker/shell";
import { getTranslator } from "@/i18n/server";
import { requirePermissionMe } from "@/lib/api/auth";
import { apiDataOr } from "@/lib/api/data";
import { parseScannedTag } from "@/lib/constants/worker";

export const dynamic = "force-dynamic";

export default async function CowTagPage({ params }: { params: Promise<{ tag: string }> }) {
  await requirePermissionMe("cow.read");

  const { tag } = await params;
  const cow = await apiDataOr<{ id: string } | null>(
    "/api/v1/worker",
    { view: "cowByTag", tag: parseScannedTag(decodeURIComponent(tag)) },
    null,
  );
  if (cow) redirect(`/employee/cows/${cow.id}`);

  const t = await getTranslator();
  return (
    <>
      <WorkerBackBar title={t("worker.nav.scan")} href="/employee/scan" />
      <WorkerMain>
        <p className="rounded-2xl bg-[#fffdf7] px-4 py-6 text-[#5c675c]">{t("worker.scan.notFound")}</p>
      </WorkerMain>
    </>
  );
}
