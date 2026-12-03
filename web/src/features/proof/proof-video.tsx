"use client";

import { useEffect, useState } from "react";

/**
 * iPhone's video loader does not send the login cookie, and it will not play a
 * file that was proxied without a proper byte range. The ticket URL is loaded
 * straight from the API.
 */
const MEDIA_ERROR = ["", "aborted", "network", "decode", "format not supported"];

function clipUrl(url: string) {
  try {
    const parsed = new URL(url);
    return `${parsed.origin}${parsed.pathname}`;
  } catch {
    return "unreadable video url";
  }
}

export function ProofVideo({
  proofId,
  className,
  controls = true,
  autoPlay = false,
  muted = false,
  loop = false,
  onEnded,
}: {
  proofId: string;
  className?: string;
  controls?: boolean;
  autoPlay?: boolean;
  muted?: boolean;
  loop?: boolean;
  onEnded?: () => void;
}) {
  const [src, setSrc] = useState<string | null>(null);
  const [lines, setLines] = useState<string[]>([]);

  function report(line: string) {
    setLines((current) => [...current, line].slice(-6));
  }

  useEffect(() => {
    let cancelled = false;
    setSrc(null);
    setLines([]);
    void (async () => {
      try {
        const res = await fetch("/api/v1/proofs/ticket", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ proofId }),
        });
        const text = await res.text();
        if (cancelled) return;
        if (!res.ok) {
          report(`ticket ${res.status} ${text.slice(0, 180)}`);
          return;
        }
        const data = JSON.parse(text) as { url?: string };
        if (!data.url) {
          report("ticket ok but no video url");
          return;
        }
        setSrc(data.url);
      } catch (error) {
        if (!cancelled) {
          report(`ticket failed ${error instanceof Error ? error.message : "unknown"}`);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [proofId]);

  const note =
    lines.length > 0 ? (
      <p className="mt-2 whitespace-pre-wrap break-all rounded-xl bg-[#214B3A] px-3 py-2 text-left font-mono text-[13px] leading-snug text-[#F4EFE6]">
        {lines.join("\n")}
      </p>
    ) : null;

  if (!src) {
    return (
      <div className={className}>
        {note}
      </div>
    );
  }

  return (
    <div>
      <video
        key={src}
        src={src}
        controls={controls}
        playsInline
        crossOrigin="anonymous"
        autoPlay={autoPlay}
        muted={muted}
        loop={loop}
        preload="auto"
        className={className}
        onEnded={onEnded}
        onError={(event) => {
          const video = event.currentTarget;
          const code = video.error?.code ?? 0;
          report(
            `video ${code} ${MEDIA_ERROR[code] ?? "unknown"} ${video.error?.message ?? ""}`.trim(),
          );
          report(`${clipUrl(video.currentSrc || src)} network ${video.networkState} ready ${video.readyState}`);
        }}
      />
      {note}
    </div>
  );
}
