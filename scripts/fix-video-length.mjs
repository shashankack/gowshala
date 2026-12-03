import fs from "node:fs";
import path from "node:path";

const indexPath = path.resolve("dist/server/index.js");
const marker = "/* video-length */";

const source = fs.readFileSync(indexPath, "utf8").trim();
if (source.includes(marker)) {
  console.log("video length wrapper already installed");
  process.exit(0);
}

const match = source.match(/^(import\{[^}]+\}from"[^"]+";var r=t\?\?\{\};)export\{([^}]+)\};?$/);
if (!match) {
  console.error("The built worker entry was not in the expected shape.");
  process.exit(1);
}

const wrapper = `
${marker}
function parseByteRange(header, size) {
  const match = /^bytes=(\\d*)-(\\d*)/i.exec(String(header).split(",")[0].trim());
  if (!match || size <= 0) return null;
  const startRaw = match[1];
  const endRaw = match[2];
  if (startRaw === "" && endRaw === "") return null;
  if (startRaw === "") {
    const suffix = Number(endRaw);
    if (!Number.isInteger(suffix) || suffix <= 0) return null;
    const length = Math.min(suffix, size);
    return { start: size - length, end: size - 1 };
  }
  const start = Number(startRaw);
  if (!Number.isInteger(start) || start < 0 || start >= size) return null;
  const end = endRaw === "" ? size - 1 : Math.min(Number(endRaw), size - 1);
  if (!Number.isInteger(end) || end < start) return null;
  return { start, end };
}
async function maybeFixVideo(request, response) {
  let path = "";
  try { path = new URL(request.url).pathname; } catch { return response; }
  if (!/\\/api\\/v1\\/proofs\\/[^/]+\\/media$/.test(path)) return response;
  if (request.method !== "GET" || (response.status !== 200 && response.status !== 206)) return response;
  const headers = new Headers(response.headers);
  headers.delete("transfer-encoding");
  headers.delete("content-encoding");
  const bytes = new Uint8Array(await response.arrayBuffer());
  let status = response.status;
  let body = bytes;
  if (status === 200) {
    const range = parseByteRange(request.headers.get("range"), bytes.length);
    if (range) {
      body = bytes.slice(range.start, range.end + 1);
      status = 206;
      headers.set("content-range", "bytes " + range.start + "-" + range.end + "/" + bytes.length);
    }
  }
  headers.set("content-length", String(body.byteLength));
  headers.set("accept-ranges", "bytes");
  headers.set("cache-control", "private, max-age=3600, no-transform");
  if (!headers.get("access-control-allow-origin")) headers.set("access-control-allow-origin", "*");
  return new Response(body, { status, headers });
}
const app = r;
r = {
  async fetch(request, env, ctx) {
    const response = await app.fetch(request, env, ctx);
    return maybeFixVideo(request, response);
  }
};
if (typeof app.scheduled === "function") r.scheduled = (event, env, ctx) => app.scheduled(event, env, ctx);
`;

fs.writeFileSync(
  indexPath,
  `${match[1]}${wrapper}export{${match[2]}};`,
);
console.log("installed video length wrapper");
