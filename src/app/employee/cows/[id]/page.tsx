import { redirect } from "next/navigation";

import { BackBar, WorkerMain } from "@/components/worker/shell";
import { CowProfileView } from "@/features/worker/cow-profile";
import { getTranslator } from "@/i18n/server";
import { requirePermission } from "@/server/permissions/check";
import { getCowProfile } from "@/server/worker/service";

export const revalidate = 0;

export default async function EmployeeCowPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ error?: string; saved?: string }>;
}) {
  try {
    await requirePermission("cow.read");
  } catch {
    redirect("/login");
  }

  const { id } = await params;
  const query = searchParams ? await searchParams : {};
  const t = await getTranslator();
  const profile = await getCowProfile(id);
  if (!profile) {
    return (
      <>
        <BackBar title={t("worker.nav.cows")} href="/employee/cows" />
        <WorkerMain>
          <p className="text-sm text-[#5c675c]">{t("worker.scan.notFound")}</p>
        </WorkerMain>
      </>
    );
  }

  return (
    <>
      <BackBar title={profile.cow.name} href="/employee/cows" />
      <WorkerMain>
        <CowProfileView
          profile={profile}
          error={query.error?.startsWith("errors.") ? query.error : null}
          saved={query.saved ?? null}
        />
      </WorkerMain>
    </>
  );
}
