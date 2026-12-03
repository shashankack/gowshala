"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { ProofVideo } from "@/features/proof/proof-video";
import { useT } from "@/i18n/locale-provider";

export function ProofWatchButton({ proofId }: { proofId: string }) {
  const t = useT();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button type="button" size="sm" variant="outline" onClick={() => setOpen(true)}>
        {t("proof.watch")}
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title={t("proof.watch")} size="sheet">
        <p className="mb-3 text-sm text-muted-foreground">{t("proof.watchHint")}</p>
        <ProofVideo
          proofId={proofId}
          controls
          autoPlay
          className="aspect-video w-full rounded-lg bg-black object-contain"
        />
      </Modal>
    </>
  );
}
