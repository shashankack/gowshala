"use client";

import { AlertTriangle } from "lucide-react";

import { HomeLink, StatusScreen } from "@/components/layout/status-screen";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n/locale-provider";

export default function AppError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useT();

  return (
    <StatusScreen
      eyebrow={t("errors.page.eyebrow")}
      title={t("errors.page.title")}
      description={t("errors.page.description")}
      icon={<AlertTriangle className="size-6" />}
      actions={
        <>
          <Button type="button" onClick={reset}>
            {t("common.retry")}
          </Button>
          <HomeLink label={t("errors.page.home")} />
        </>
      }
    />
  );
}
