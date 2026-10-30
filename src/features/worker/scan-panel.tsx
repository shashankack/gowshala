"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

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
      <p className="text-[#5c675c]">{t("worker.scan.hint")}</p>
      <div className="overflow-hidden rounded-[1.6rem] bg-[#1c2b24]">
        <video ref={videoRef} playsInline muted className={cameraOn ? "aspect-[3/4] w-full object-cover" : "hidden"} />
        {!cameraOn ? (
          <button type="button" onClick={() => void startCamera()} className="aspect-[3/4] w-full text-[#fffdf7]">
            {t("worker.scan.allow")}
          </button>
        ) : null}
      </div>
      {error ? <p className="text-sm text-[#a33b24]">{error}</p> : null}
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          openTag(tag);
        }}
      >
        <label className="block text-sm font-semibold text-[#214b3a]" htmlFor="tag">
          {t("worker.scan.enterTag")}
        </label>
        <input
          id="tag"
          value={tag}
          onChange={(event) => setTag(event.target.value)}
          className="h-12 w-full rounded-2xl border border-[#214b3a]/10 bg-[#fffdf7] px-3"
        />
        <button type="submit" className="h-12 w-full rounded-full bg-[#214b3a] font-semibold text-[#fffdf7]">
          {t("worker.scan.go")}
        </button>
      </form>
    </div>
  );
}
