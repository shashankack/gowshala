import { OwnerMain } from "@/components/owner/shell";
import { HerdGrid } from "@/features/worker/herd";
import { getTranslator } from "@/i18n/server";
import { requireOwnerPage } from "@/server/owner/guard";
import { listHerd } from "@/server/worker/service";

export const revalidate = 0;

export default async function OwnerHerdPage() {
  await requireOwnerPage();
  const t = await getTranslator();
  let cows: Awaited<ReturnType<typeof listHerd>> = [];
  try {
    cows = await listHerd();
  } catch {
    cows = [];
  }
  return (
    <OwnerMain>
      <HerdGrid cows={cows} title={t("owner.livestock.title")} hrefBase="/admin/herd" showScan={false} />
    </OwnerMain>
  );
}
