"use client";

import { useState } from "react";
import { IconPlus } from "@/components/icons";

import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { OpenMilkSessionForm } from "@/features/milk/forms";
import { useT } from "@/i18n/locale-provider";

export function MilkStartSessionButton({
  defaultShift,
  returnTo = "/admin/milk",
}: {
  defaultShift: "MORNING" | "EVENING" | "CUSTOM";
  returnTo?: string;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button type="button" size="sm" onClick={() => setOpen(true)}>
        <IconPlus className="size-4" />
        {t("admin.milk.startSession")}
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={t("admin.milk.startSession")}
        size="md"
      >
        <OpenMilkSessionForm defaultShift={defaultShift} returnTo={returnTo} />
      </Modal>
    </>
  );
}
