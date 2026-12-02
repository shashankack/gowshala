"use client";

import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { useT } from "@/i18n/locale-provider";

type Phase = "idle" | "ready" | "recording" | "uploading" | "done" | "error";

function shownError(message: string, t: (key: string) => string) {
  return message.startsWith("errors.") ? t(message) : message;
}

async function readErrorMessage(res: Response, fallback: string, t: (key: string) => string) {
  const text = await res.text();
  try {
    const data = JSON.parse(text) as { error?: string };
    if (data.error) return shownError(data.error, t);
  } catch {
    /* plain-text body (e.g. Cloudflare 413) */
  }
  if (res.status === 413 || /payload too large/i.test(text)) {
    return "Video is too large to upload. Try again shorter / lower quality.";
  }
  return text.trim().slice(0, 160) || fallback;
}

export function LiveProofRecorder({
  taskId,
  minSeconds,
  maxSeconds,
  onConfirmed,
  autoOpenCamera = false,
  variant = "card",
  proofPhase = "PRIMARY",
  compact = false,
}: {
  taskId: string;
  minSeconds: number;
  maxSeconds: number;
  onConfirmed?: (proofId?: string) => void;
  autoOpenCamera?: boolean;
  variant?: "card" | "plain";
  proofPhase?: "PRIMARY" | "BEFORE" | "AFTER";
  compact?: boolean;
}) {
  const t = useT();
  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const startedAtRef = useRef<number>(0);
  const maxTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoOpenedRef = useRef(false);

  const [phase, setPhase] = useState<Phase>("idle");
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [proofId, setProofId] = useState<string | null>(null);

  // Attach stream after <video> is mounted (phase leaves idle).
  useEffect(() => {
    const video = videoRef.current;
    const stream = streamRef.current;
    if (!video || !stream) return;
    if (video.srcObject !== stream) {
      video.srcObject = stream;
    }
    void video.play().catch(() => undefined);
  }, [phase]);

  useEffect(() => {
    return () => {
      if (maxTimerRef.current) clearTimeout(maxTimerRef.current);
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  useEffect(() => {
    if (!autoOpenCamera || autoOpenedRef.current) return;
    autoOpenedRef.current = true;
    void openCamera();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- open once on mount when requested
  }, [autoOpenCamera]);

  useEffect(() => {
    if (phase !== "recording") return;
    const id = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAtRef.current) / 1000));
    }, 200);
    return () => clearInterval(id);
  }, [phase]);

  async function ensureSession() {
    const res = await fetch("/api/v1/proofs/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ taskId, phase: proofPhase }),
    });
    if (!res.ok) {
      throw new Error(await readErrorMessage(res, t("errors.proof.failedSession"), t));
    }
    const data = (await res.json()) as {
      ok?: boolean;
      proofId?: string;
      alreadyConfirmed?: boolean;
      error?: string;
    };
    if (!data.proofId) {
      throw new Error(data.error ? shownError(data.error, t) : t("errors.proof.failedSession"));
    }
    if (data.alreadyConfirmed) {
      setPhase("done");
      onConfirmed?.(data.proofId);
      return null;
    }
    setProofId(data.proofId);
    return data.proofId;
  }

  async function openCamera() {
    setError(null);
    try {
      const sessionId = await ensureSession();
      if (!sessionId) return;

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 640 },
            height: { ideal: 480 },
            frameRate: { ideal: 24, max: 30 },
          },
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: {
            facingMode: "user",
            width: { ideal: 640 },
            height: { ideal: 480 },
          },
        });
      }

      streamRef.current = stream;
      setPhase("ready");
    } catch (err) {
      setPhase("error");
      setError(err instanceof Error ? err.message : t("errors.proof.cameraFailed"));
    }
  }

  function pickMimeType() {
    // H.264 MP4 plays on iPhone and Mac. WebM does not.
    const candidates = [
      "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
      "video/mp4;codecs=avc1.42E01E",
      "video/mp4",
      "video/webm;codecs=vp8,opus",
      "video/webm;codecs=vp8",
      "video/webm",
    ];
    for (const type of candidates) {
      if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(type)) {
        return type;
      }
    }
    return "";
  }

  function startRecording() {
    const stream = streamRef.current;
    if (!stream) return;
    setError(null);
    chunksRef.current = [];
    const mimeType = pickMimeType();
    const options: MediaRecorderOptions = {
      videoBitsPerSecond: 350_000,
      audioBitsPerSecond: 32_000,
    };
    if (mimeType) options.mimeType = mimeType;

    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream, options);
    } catch {
      recorder = new MediaRecorder(stream);
    }
    mediaRecorderRef.current = recorder;
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunksRef.current.push(event.data);
    };
    recorder.onstop = () => {
      void finishAndUpload(recorder.mimeType || mimeType || "video/webm");
    };
    startedAtRef.current = Date.now();
    setElapsed(0);
    // One complete file. Timesliced chunks leave the MP4 index at a place Safari cannot play.
    recorder.start();
    setPhase("recording");
    if (maxTimerRef.current) clearTimeout(maxTimerRef.current);
    maxTimerRef.current = setTimeout(() => {
      if (mediaRecorderRef.current?.state === "recording") {
        mediaRecorderRef.current.stop();
      }
    }, maxSeconds * 1000);
  }

  function stopRecording() {
    const elapsedSec = (Date.now() - startedAtRef.current) / 1000;
    if (elapsedSec < minSeconds) {
      setError(t("proof.recorder.tooShort", { min: minSeconds }));
      return;
    }
    if (mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.stop();
    }
  }

  async function finishAndUpload(mimeType: string) {
    if (maxTimerRef.current) clearTimeout(maxTimerRef.current);
    const durationSeconds = Math.max(
      1,
      Math.round((Date.now() - startedAtRef.current) / 1000),
    );
    if (durationSeconds < minSeconds) {
      setPhase("ready");
      setError(t("proof.recorder.tooShort", { min: minSeconds }));
      return;
    }
    if (durationSeconds > maxSeconds + 1) {
      setPhase("ready");
      setError(t("proof.recorder.tooLong", { max: maxSeconds }));
      return;
    }

    setPhase("uploading");
    const blob = new Blob(chunksRef.current, { type: mimeType });
    const id = proofId ?? (await ensureSession());
    if (!id) return;

    try {
      const initRes = await fetch(`/api/v1/proofs/${id}/upload/init`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mimeType }),
      });
      if (!initRes.ok) {
        throw new Error(await readErrorMessage(initRes, t("errors.proof.failedUpload"), t));
      }
      const init = (await initRes.json()) as {
        alreadyConfirmed?: boolean;
        uploadId?: string;
        key?: string;
        maxPartBytes?: number;
        ok?: boolean;
      };
      if (init.alreadyConfirmed) {
        streamRef.current?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        setPhase("done");
        onConfirmed?.(id);
        return;
      }
      if (!init.uploadId || !init.key) {
        throw new Error(t("errors.proof.failedUpload"));
      }

      const partSize = init.maxPartBytes ?? 512 * 1024;
      const parts: { partNumber: number; etag: string }[] = [];
      let partNumber = 1;
      for (let offset = 0; offset < blob.size; offset += partSize, partNumber += 1) {
        const chunk = blob.slice(offset, offset + partSize);
        const partRes = await fetch(
          `/api/v1/proofs/${id}/upload/part?uploadId=${encodeURIComponent(init.uploadId)}&key=${encodeURIComponent(init.key)}&partNumber=${partNumber}`,
          {
            method: "PUT",
            headers: { "Content-Type": "application/octet-stream" },
            body: chunk,
          },
        );
        if (!partRes.ok) {
          throw new Error(await readErrorMessage(partRes, t("errors.proof.failedUpload"), t));
        }
        const partData = (await partRes.json()) as { etag?: string; alreadyConfirmed?: boolean };
        if (partData.alreadyConfirmed) {
          streamRef.current?.getTracks().forEach((track) => track.stop());
          streamRef.current = null;
          setPhase("done");
          onConfirmed?.(id);
          return;
        }
        if (!partData.etag) throw new Error(t("errors.proof.failedUpload"));
        parts.push({ partNumber, etag: partData.etag });
      }

      const completeRes = await fetch(`/api/v1/proofs/${id}/upload/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          uploadId: init.uploadId,
          key: init.key,
          mimeType,
          sizeBytes: blob.size,
          durationSeconds,
          deviceCapturedAt: new Date(startedAtRef.current).toISOString(),
          parts,
        }),
      });
      if (!completeRes.ok) {
        throw new Error(await readErrorMessage(completeRes, t("errors.proof.failedUpload"), t));
      }
      const data = (await completeRes.json()) as { ok?: boolean; error?: string };
      if (!data.ok) {
        throw new Error(data.error ? shownError(data.error, t) : t("errors.proof.failedUpload"));
      }

      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setPhase("done");
      onConfirmed?.(id);
    } catch (err) {
      setPhase("ready");
      setError(err instanceof Error ? err.message : t("errors.proof.failedUpload"));
    }
  }

  const showPreview = phase !== "idle" && phase !== "done" && phase !== "error";

  return (
    <div
      className={
        variant === "card"
          ? "space-y-3 rounded-xl border border-primary/25 bg-primary-soft p-3"
          : "space-y-3"
      }
    >
      {compact ? null : (
        <p className="text-sm text-muted-foreground">
          {t("proof.recorder.hint", { min: minSeconds, max: maxSeconds })}
        </p>
      )}

      {showPreview ? (
        <video
          ref={videoRef}
          muted
          autoPlay
          playsInline
          className={compact ? "aspect-[3/4] w-full rounded-xl bg-black object-cover" : "aspect-[3/4] w-full rounded-lg bg-black object-cover"}
        />
      ) : null}

      {phase === "recording" ? (
        <p className="text-center text-sm font-semibold text-primary">
          {t("proof.recorder.recording", { seconds: elapsed, max: maxSeconds })}
        </p>
      ) : null}

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      {phase === "done" ? (
        <p className="text-sm font-semibold text-primary">{t("proof.recorder.success")}</p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {phase === "idle" || phase === "error" ? (
          <Button type="button" size="sm" onClick={() => void openCamera()}>
            {t("proof.recorder.openCamera")}
          </Button>
        ) : null}
        {phase === "ready" ? (
          <Button type="button" size="sm" onClick={startRecording}>
            {t("proof.recorder.start")}
          </Button>
        ) : null}
        {phase === "recording" ? (
          <Button type="button" size="sm" variant="secondary" onClick={stopRecording}>
            {t("proof.recorder.stop")}
          </Button>
        ) : null}
        {phase === "uploading" ? (
          <Button type="button" size="sm" disabled>
            {t("proof.recorder.uploading")}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
