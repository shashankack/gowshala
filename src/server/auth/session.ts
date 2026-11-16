import { waitUntil } from "cloudflare:workers";
import { and, eq, gt } from "drizzle-orm";
import { cookies, headers } from "next/headers";

import { getDb } from "@/db/client";
import { sessions, users } from "@/db/schema";
import { SESSION_COOKIE, SESSION_TTL_SECONDS } from "@/lib/constants/auth";
import { createSessionToken, sha256Hex } from "@/server/auth/crypto";

const SESSION_CACHE_MS = 60_000;
const LAST_SEEN_GAP_MS = 5 * 60_000;

type CachedSession = {
  at: number;
  user: SessionUser;
  sessionId: string;
  lastSeenAt: string;
};

const sessionCache = new Map<string, CachedSession>();

function expiresAtIso(ttlSeconds = SESSION_TTL_SECONDS) {
  return new Date(Date.now() + ttlSeconds * 1000).toISOString();
}

export type SessionUser = {
  id: string;
  email: string | null;
  phone: string | null;
  displayName: string;
  isActive: boolean;
};

/** Prefer Authorization Bearer (Vercel BFF → Worker); fall back to cookie. */
export async function getSessionToken(): Promise<string | null> {
  const hdrs = await headers();
  const auth = hdrs.get("authorization");
  if (auth?.toLowerCase().startsWith("bearer ")) {
    const token = auth.slice(7).trim();
    if (token) return token;
  }

  const cookieStore = await cookies();
  return cookieStore.get(SESSION_COOKIE)?.value ?? null;
}

export async function createSession(
  userId: string,
  options?: { setCookie?: boolean },
): Promise<{ sessionId: string; token: string }> {
  const db = getDb();
  const token = createSessionToken();
  const tokenHash = await sha256Hex(token);
  const id = crypto.randomUUID();
  const hdrs = await headers();
  const setCookie = options?.setCookie !== false;

  await db.insert(sessions).values({
    id,
    userId,
    tokenHash,
    expiresAt: expiresAtIso(),
    userAgent: hdrs.get("user-agent"),
    ipAddress: hdrs.get("cf-connecting-ip") ?? hdrs.get("x-forwarded-for"),
  });

  if (setCookie) {
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: SESSION_TTL_SECONDS,
    });
  }

  return { sessionId: id, token };
}

export async function destroySession(explicitToken?: string | null) {
  const token = explicitToken ?? (await getSessionToken());
  if (token) {
    const tokenHash = await sha256Hex(token);
    sessionCache.delete(tokenHash);
    const db = getDb();
    await db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
  }

  try {
    const cookieStore = await cookies();
    cookieStore.delete(SESSION_COOKIE);
  } catch {
    /* cookie store unavailable in some Worker contexts */
  }
}

function seenRecently(lastSeenAt: string, nowMs: number) {
  const seen = Date.parse(lastSeenAt);
  return !Number.isNaN(seen) && nowMs - seen < LAST_SEEN_GAP_MS;
}

/** Record activity without making the response wait on a D1 write. */
function noteLastSeen(sessionId: string, lastSeenAt: string) {
  const nowMs = Date.now();
  if (seenRecently(lastSeenAt, nowMs)) return lastSeenAt;
  const now = new Date(nowMs).toISOString();
  waitUntil(
    getDb()
      .update(sessions)
      .set({ lastSeenAt: now })
      .where(eq(sessions.id, sessionId))
      .then(() => undefined),
  );
  return now;
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const token = await getSessionToken();
  if (!token) return null;

  const tokenHash = await sha256Hex(token);
  const nowMs = Date.now();
  const hit = sessionCache.get(tokenHash);
  if (hit && nowMs - hit.at < SESSION_CACHE_MS) {
    hit.lastSeenAt = noteLastSeen(hit.sessionId, hit.lastSeenAt);
    return hit.user;
  }

  const db = getDb();
  const now = new Date(nowMs).toISOString();

  const row = await db
    .select({
      sessionId: sessions.id,
      userId: users.id,
      email: users.email,
      phone: users.phone,
      displayName: users.displayName,
      isActive: users.isActive,
      lastSeenAt: sessions.lastSeenAt,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, now)))
    .get();

  if (!row || !row.isActive) {
    sessionCache.delete(tokenHash);
    if (token) await destroySession(token);
    return null;
  }

  const user: SessionUser = {
    id: row.userId,
    email: row.email,
    phone: row.phone,
    displayName: row.displayName,
    isActive: row.isActive,
  };
  const lastSeenAt = noteLastSeen(row.sessionId, row.lastSeenAt);
  if (sessionCache.size > 200) sessionCache.clear();
  sessionCache.set(tokenHash, {
    at: nowMs,
    user,
    sessionId: row.sessionId,
    lastSeenAt,
  });
  return user;
}

export async function requireUser() {
  const user = await getSessionUser();
  if (!user) {
    throw new Error("Unauthorized");
  }
  return user;
}
