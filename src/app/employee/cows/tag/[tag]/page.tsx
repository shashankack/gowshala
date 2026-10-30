import { redirect } from "next/navigation";

import { BackBar, WorkerMain } from "@/components/worker/shell";
import { getTranslator } from "@/i18n/server";
import { parseScannedTag } from "@/lib/constants/worker";
import { requirePermission } from "@/server/permissions/check";
import { findCowByTag } from "@/server/worker/service";

export const revalidate = 0;

export default async function CowTagPage({ params }: { params: Promise<{ tag: string }> }) {
  try {
    await requirePermission("cow.read");
  } catch {
    redirect("/login");
  }

  const { tag } = await params;
  const cow = await findCowByTag(parseScannedTag(decodeURIComponent(tag)));
  if (cow) redirect(`/employee/cows/${cow.id}`);

  const t = await getTranslator();
  return (
    <>
      <BackBar title={t("worker.nav.scan")} href="/employee/scan" />
      <WorkerMain>
        <p className="rounded-2xl bg-[#fffdf7] px-4 py-6 text-[#5c675c]">{t("worker.scan.notFound")}</p>
      </WorkerMain>
    </>
  );
}
