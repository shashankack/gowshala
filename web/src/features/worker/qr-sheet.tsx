"use client";

import { useMemo, useState } from "react";

import { IconDownload, IconPrint } from "@/components/icons";
import { useT } from "@/i18n/locale-provider";
import { cowQrPayload, drawQr, qrSvg } from "@/lib/qr/svg";

export type QrCow = {
  id: string;
  name: string;
  tag: string | null;
  internalCode: string;
};

export function QrSheet({ cows, origin }: { cows: QrCow[]; origin: string }) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const host = origin || (typeof window !== "undefined" ? window.location.origin : "");

  const cards = useMemo(
    () =>
      cows.map((cow) => {
        const tag = cow.tag ?? cow.internalCode;
        const payload = cowQrPayload(host, tag);
        return { ...cow, tag, payload, svg: qrSvg(payload, 168) };
      }),
    [cows, host],
  );

  async function downloadSheet() {
    if (!cards.length || busy) return;
    setBusy(true);
    try {
      const blob = await renderSheetPng(cards, t("worker.qr.title"));
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "gowshala-cow-qr.png";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    } finally {
      setBusy(false);
    }
  }

  if (!cards.length) {
    return <p className="rounded-[1.5rem] bg-[#fffdf7] px-4 py-8 text-center text-[#5c675c]">{t("worker.qr.empty")}</p>;
  }

  return (
    <>
      <p className="no-print text-sm text-[#5c675c]">{t("worker.qr.hint")}</p>
      <div className="no-print grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => void downloadSheet()}
          disabled={busy}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#214b3a] px-3 text-sm font-semibold text-[#fffdf7] disabled:opacity-60"
        >
          <IconDownload className="size-5" />
          {busy ? t("worker.qr.downloading") : t("worker.qr.download")}
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#fffdf7] px-3 text-sm font-semibold text-[#214b3a] ring-1 ring-[#214b3a]/15"
        >
          <IconPrint className="size-5" />
          {t("worker.qr.print")}
        </button>
      </div>

      <div className="qr-print-grid grid grid-cols-2 gap-3">
        {cards.map((cow) => (
          <article
            key={cow.id}
            className="qr-print-card flex flex-col items-center rounded-2xl bg-[#fffdf7] px-3 py-4 text-center"
          >
            <div
              className="mx-auto aspect-square w-[72%] max-w-[168px]"
              dangerouslySetInnerHTML={{ __html: cow.svg }}
            />
            <p className="mt-3 font-semibold text-[#214b3a]">{cow.name}</p>
            <p className="text-xs text-[#7c8775]">{cow.tag}</p>
          </article>
        ))}
      </div>
    </>
  );
}

function renderSheetPng(cards: { name: string; tag: string; payload: string }[], title: string) {
  const cols = 2;
  const scale = 2;
  const pageW = 1240;
  const pad = 48;
  const gap = 28;
  const cardW = (pageW - pad * 2 - gap) / cols;
  const qrSize = Math.round(cardW * 0.62);
  const cardH = qrSize + 110;
  const rows = Math.ceil(cards.length / cols);
  const pageH = pad + 72 + rows * cardH + (rows - 1) * gap + pad;

  const canvas = document.createElement("canvas");
  canvas.width = pageW * scale;
  canvas.height = pageH * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.scale(scale, scale);

  ctx.fillStyle = "#f6f0e4";
  ctx.fillRect(0, 0, pageW, pageH);
  ctx.fillStyle = "#214b3a";
  ctx.font = "600 36px Mukta, Noto Sans Kannada, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(title, pageW / 2, pad + 28);

  cards.forEach((cow, index) => {
    const col = index % cols;
    const row = Math.floor(index / cols);
    const x = pad + col * (cardW + gap);
    const y = pad + 72 + row * (cardH + gap);
    roundRect(ctx, x, y, cardW, cardH, 24, "#ffffff");
    const qrX = x + (cardW - qrSize) / 2;
    const qrY = y + 28;
    drawQr(ctx, cow.payload, qrX, qrY, qrSize, "#214b3a", "#ffffff");
    ctx.fillStyle = "#214b3a";
    ctx.textAlign = "center";
    ctx.font = "600 28px Mukta, Noto Sans Kannada, sans-serif";
    ctx.fillText(cow.name, x + cardW / 2, qrY + qrSize + 36);
    ctx.fillStyle = "#5c675c";
    ctx.font = "500 20px Mukta, sans-serif";
    ctx.fillText(cow.tag, x + cardW / 2, qrY + qrSize + 64);
  });

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("png"))), "image/png");
  });
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}
