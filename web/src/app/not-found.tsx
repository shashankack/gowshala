import { IconPin } from "@/components/icons";

import { HomeLink, StatusScreen } from "@/components/layout/status-screen";
import { getTranslator } from "@/i18n/server";

export default async function NotFound() {
  const t = await getTranslator();

  return (
    <StatusScreen
      eyebrow={t("errors.notFound.eyebrow")}
      title={t("errors.notFound.title")}
      description={t("errors.notFound.description")}
      icon={<IconPin className="size-6" />}
      actions={<HomeLink label={t("errors.page.home")} />}
    />
  );
}
