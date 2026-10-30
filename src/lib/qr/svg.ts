import qrcode from "@/lib/qr/qrcode.js";

const QUIET = 2;

export function makeQr(text: string) {
  const qr = qrcode(0, "M");
  qr.addData(text);
  qr.make();
  return qr;
}

export function qrSvg(text: string, size = 168, fill = "#214b3a", paper = "#fffdf7") {
  const qr = makeQr(text);
  const count = qr.getModuleCount();
  const modules = count + QUIET * 2;
  const cell = size / modules;
  let path = "";
  for (let row = 0; row < count; row += 1) {
    for (let col = 0; col < count; col += 1) {
      if (qr.isDark(row, col)) {
        const x = (col + QUIET) * cell;
        const y = (row + QUIET) * cell;
        path += `M${x} ${y}h${cell}v${cell}h-${cell}z`;
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="100%" height="100%" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="${paper}"/><path d="${path}" fill="${fill}"/></svg>`;
}

export function cowQrPayload(origin: string, tag: string) {
  const host = origin.replace(/\/$/, "");
  return host ? `${host}/employee/cows/tag/${encodeURIComponent(tag)}` : tag;
}

export function drawQr(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  fill = "#214b3a",
  paper = "#ffffff",
) {
  const qr = makeQr(text);
  const count = qr.getModuleCount();
  const modules = count + QUIET * 2;
  const cell = size / modules;
  ctx.fillStyle = paper;
  ctx.fillRect(x, y, size, size);
  ctx.fillStyle = fill;
  for (let row = 0; row < count; row += 1) {
    for (let col = 0; col < count; col += 1) {
      if (qr.isDark(row, col)) {
        ctx.fillRect(x + (col + QUIET) * cell, y + (row + QUIET) * cell, cell + 0.4, cell + 0.4);
      }
    }
  }
}
