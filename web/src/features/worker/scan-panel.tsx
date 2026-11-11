"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusAlert } from "@/components/ui/status-alert";
import { useT } from "@/i18n/locale-provider";
import { parseScannedTag } from "@/lib/constants/worker";

type Detector = {
  detect: (source: HTMLVideoElement) => Promise<{ rawValue?: string }[]>;
};

export function ScanPanel() {
  const t = useT();
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [tag, setTag] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [cameraOn, setCameraOn] = useState(false);

  useEffect(() => {
    return () => {
      const stream = videoRef.current?.srcObject;
      if (stream instanceof MediaStream) stream.getTracks().forEach((track) => track.stop());
    };
  }, []);

  async function startCamera() {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      const video = videoRef.current;
      if (!video) return;
      video.srcObject = stream;
      await video.play();
      setCameraOn(true);
      const BarcodeDetectorCtor = (window as Window & { BarcodeDetector?: new (opts: { formats: string[] }) => Detector }).BarcodeDetector;
      if (!BarcodeDetectorCtor) return;
      const detector = new BarcodeDetectorCtor({ formats: ["qr_code"] });
      const tick = async () => {
        if (!videoRef.current || videoRef.current.readyState < 2) {
          requestAnimationFrame(() => void tick());
          return;
        }
        try {
          const codes = await detector.detect(videoRef.current);
          const raw = codes[0]?.rawValue;
          if (raw) {
            stream.getTracks().forEach((track) => track.stop());
            openTag(raw);
            return;
          }
        } catch {
          /* keep scanning */
        }
        requestAnimationFrame(() => void tick());
      };
      void tick();
    } catch {
      setError(t("worker.scan.allow"));
    }
  }

  function openTag(raw: string) {
    const parsed = parseScannedTag(raw);
    if (!parsed) return;
    router.push(`/employee/cows/tag/${encodeURIComponent(parsed)}`);
  }

  return (
    <div className="space-y-4">
      <p className="text-muted-foreground">{t("worker.scan.hint")}</p>
      <div className="overflow-hidden rounded-[1.6rem] bg-foreground">
        <video ref={videoRef} playsInline muted className={cameraOn ? "aspect-[3/4] w-full object-cover" : "hidden"} />
        {!cameraOn ? (
          <Button
            type="button"
            variant="ghost"
            onClick={() => void startCamera()}
            className="aspect-[3/4] h-auto w-full rounded-none text-background hover:bg-transparent hover:text-background"
          >
            {t("worker.scan.allow")}
          </Button>
        ) : null}
      </div>
      {error ? <StatusAlert tone="error">{error}</StatusAlert> : null}
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          openTag(tag);
        }}
      >
        <Label htmlFor="tag" className="font-semibold text-primary">
          {t("worker.scan.enterTag")}
        </Label>
        <Input id="tag" value={tag} onChange={(event) => setTag(event.target.value)} />
        <Button type="submit" size="lg" className="h-12 w-full md:h-12">
          {t("worker.scan.go")}
        </Button>
      </form>
    </div>
  );
}
