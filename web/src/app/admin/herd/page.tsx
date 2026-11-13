import { OwnerMain } from "@/components/owner/shell";
import { HerdGrid } from "@/features/worker/herd";
import { getTranslator } from "@/i18n/server";
import { afterGate, requireOwnerMe } from "@/lib/api/auth";
import { apiDataOr } from "@/lib/api/data";
import type { HerdCow } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function OwnerHerdPage() {
  const cowsPromise = afterGate(
    requireOwnerMe(),
    apiDataOr<HerdCow[]>("/api/v1/worker", { view: "herd" }, []),
  );
  const t = await getTranslator();
  const cows = await cowsPromise;
  return (
    <OwnerMain>
      <HerdGrid cows={cows} title={t("owner.livestock.title")} hrefBase="/admin/herd" showScan={false} />
    </OwnerMain>
  );
}
