import { env } from "cloudflare:workers";

const TICKET_TTL_MS = 10 * 60 * 1000;

function bytesToBase64Url(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

async function sign(payload: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(env.SESSION_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload)));
  return bytesToBase64Url(sig);
}

/** iOS loads video outside the page cookie jar, so the clip URL carries this ticket. */
export async function signMediaTicket(proofId: string) {
  const exp = Date.now() + TICKET_TTL_MS;
  const sig = await sign(`${proofId}.${exp}`);
  return `${exp}.${sig}`;
}

export async function verifyMediaTicket(proofId: string, ticket: string) {
  const splitAt = ticket.indexOf(".");
  if (splitAt <= 0) return false;
  const exp = Number(ticket.slice(0, splitAt));
  const sig = ticket.slice(splitAt + 1);
  if (!Number.isFinite(exp) || exp < Date.now() || !sig) return false;
  const expected = await sign(`${proofId}.${exp}`);
  if (expected.length !== sig.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0;
}
