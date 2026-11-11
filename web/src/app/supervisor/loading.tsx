import { PageLoading } from "@/components/layout/status-screen";
import { getTranslator } from "@/i18n/server";

export default async function SupervisorLoading() {
  const t = await getTranslator();
  return <PageLoading label={t("common.loading")} />;
}