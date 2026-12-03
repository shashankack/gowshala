"use client";

import { useEffect, useState } from "react";

/**
 * iPhone's video loader does not send the login cookie, and it will not play a
 * file that was proxied without a proper byte range. The ticket URL is loaded
 * straight from the API.
 */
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

  useEffect(() => {
    let cancelled = false;
    setSrc(null);
    void (async () => {
      const res = await fetch("/api/v1/proofs/ticket", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ proofId }),
      });
      if (!res.ok || cancelled) return;
      const data = (await res.json()) as { url?: string };
      if (!cancelled && data.url) setSrc(data.url);
    })();
    return () => {
      cancelled = true;
    };
  }, [proofId]);

  if (!src) {
    return <div className={className} />;
  }

  return (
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
    />
  );
}
