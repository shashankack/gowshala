"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { PendingButton } from "@/components/ui/pending-button";
import { Modal } from "@/components/ui/modal";
import { StatusAlert } from "@/components/ui/status-alert";
import { LiveProofRecorder } from "@/features/proof/live-recorder";
import { completeTaskAction, startTaskAction } from "@/features/tasks/actions";
import { useT } from "@/i18n/locale-provider";

type ModalKind = "record" | "preview" | null;

export function EmployeeTaskActions({
  taskId,
  status,
  proofType,
  proofMinSeconds,
  proofMaxSeconds,
  initialProofConfirmed = false,
  initialProofId = null,
  onProofChange,
}: {
  taskId: string;
  status: string;
  proofType: string;
  proofMinSeconds: number;
  proofMaxSeconds: number;
  initialProofConfirmed?: boolean;
  initialProofId?: string | null;
  onProofChange?: (next: { confirmed: boolean; proofId: string | null }) => void;
}) {
  const t = useT();
  const needsProof = proofType === "VIDEO";
  const [proofConfirmed, setProofConfirmed] = useState(initialProofConfirmed);
  const [proofId, setProofId] = useState<string | null>(initialProofId);
  const [retakeKey, setRetakeKey] = useState(0);
  const [retakeBusy, setRetakeBusy] = useState(false);
  const [retakeError, setRetakeError] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalKind>(null);

  const canStart = ["SCHEDULED", "ASSIGNED", "OVERDUE"].includes(status) && status !== "IN_PROGRESS";
  const showProofUi = needsProof && ["IN_PROGRESS", "OVERDUE"].includes(status);
  const canCompleteStatus = needsProof
    ? ["IN_PROGRESS", "OVERDUE"].includes(status)
    : ["IN_PROGRESS", "ASSIGNED", "OVERDUE"].includes(status);
  const canComplete = canCompleteStatus && (!needsProof || proofConfirmed);

  function setProof(next: { confirmed: boolean; proofId: string | null }) {
    setProofConfirmed(next.confirmed);
    setProofId(next.proofId);
    onProofChange?.(next);
  }

  async function openRecordModal(retake: boolean) {
    setRetakeError(null);
    if (retake) {
      setRetakeBusy(true);
      try {
        const res = await fetch("/api/v1/proofs/retake", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ taskId }),
        });
        const data = (await res.json()) as { ok?: boolean; proofId?: string; error?: string };
        if (!res.ok || !data.ok) {
          throw new Error(
            data.error?.startsWith("errors.") ? t(data.error) : data.error || t("errors.proof.failedUpload"),
          );
        }
        setProof({ confirmed: false, proofId: data.proofId ?? null });
        setRetakeKey((k) => k + 1);
      } catch (err) {
        setRetakeError(err instanceof Error ? err.message : t("errors.proof.failedUpload"));
        setRetakeBusy(false);
        return;
      } finally {
        setRetakeBusy(false);
      }
    }
    setModal("record");
  }

  return (
    <div className="space-y-3">
      {showProofUi && !proofConfirmed ? (
        <p className="text-xs text-muted-foreground">{t("proof.recorder.completeLocked")}</p>
      ) : null}
      {showProofUi && proofConfirmed ? (
        <p className="text-xs font-medium text-primary">{t("proof.recorder.success")}</p>
      ) : null}
      {retakeError ? <StatusAlert tone="error">{retakeError}</StatusAlert> : null}

      <div className="flex flex-wrap gap-2">
        {canStart ? (
          <form action={startTaskAction}>
            <input type="hidden" name="taskId" value={taskId} />
            <PendingButton type="submit" size="sm" pendingLabel={t("common.saving")}>
              {t("common.start")}
            </PendingButton>
          </form>
        ) : null}

        {showProofUi && !proofConfirmed ? (
          <Button type="button" size="sm" onClick={() => void openRecordModal(false)}>
            {t("proof.recorder.create")}
          </Button>
        ) : null}

        {showProofUi && proofConfirmed ? (
          <>
            <Button type="button" size="sm" variant="outline" onClick={() => setModal("preview")}>
              {t("proof.watch")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={retakeBusy}
              onClick={() => void openRecordModal(true)}
            >
              {retakeBusy ? t("proof.recorder.retaking") : t("proof.recorder.retake")}
            </Button>
          </>
        ) : null}

        {canComplete ? (
          <form action={completeTaskAction}>
            <input type="hidden" name="taskId" value={taskId} />
            <PendingButton type="submit" size="sm" variant="secondary" pendingLabel={t("common.saving")}>
              {t("common.complete")}
            </PendingButton>
          </form>
        ) : canCompleteStatus ? (
          <Button type="button" size="sm" variant="secondary" disabled>
            {t("common.complete")}
          </Button>
        ) : null}
      </div>

      <Modal
        open={modal === "record"}
        onClose={() => setModal(null)}
        title={t("proof.recorder.title")}
        size="full"
      >
        <LiveProofRecorder
          key={retakeKey}
          taskId={taskId}
          minSeconds={proofMinSeconds}
          maxSeconds={proofMaxSeconds}
          autoOpenCamera
          variant="plain"
          onConfirmed={(id) => {
            setProof({ confirmed: true, proofId: id ?? proofId });
            setModal(null);
          }}
        />
      </Modal>

      <Modal
        open={modal === "preview" && Boolean(proofId)}
        onClose={() => setModal(null)}
        title={t("proof.watch")}
        size="sheet"
      >
        <p className="mb-3 text-sm text-muted-foreground">{t("proof.watchHint")}</p>
        {proofId ? (
          <video
            key={proofId}
            controls
            playsInline
            autoPlay
            className="aspect-[3/4] w-full rounded-lg bg-black object-contain"
            src={`/api/v1/proofs/${proofId}/media`}
          />
        ) : null}
      </Modal>
    </div>
  );
}
