import { WorkerBackBar, WorkerMain } from "@/components/worker/shell";
import { CowProfileView } from "@/features/worker/cow-profile";
import { getTranslator } from "@/i18n/server";
import { requirePermissionMe } from "@/lib/api/auth";
import { apiData } from "@/lib/api/data";
import type { CowProfile } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function EmployeeCowPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ error?: string; saved?: string }>;
}) {
  await requirePermissionMe("cow.read");

  const { id } = await params;
  const query = searchParams ? await searchParams : {};
  const t = await getTranslator();
  const profile = await apiData<CowProfile | null>("/api/v1/worker", { view: "cow", id });
  if (!profile) {
    return (
      <>
        <WorkerBackBar title={t("worker.nav.cows")} href="/employee/cows" />
        <WorkerMain>
          <p className="text-sm text-muted-foreground">{t("worker.scan.notFound")}</p>
        </WorkerMain>
      </>
    );
  }

  return (
    <>
      <WorkerBackBar title={profile.cow.name} href="/employee/cows" />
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
