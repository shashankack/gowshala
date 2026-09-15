import { and, eq, gt } from "drizzle-orm";
import { cookies, headers } from "next/headers";

import { getDb } from "@/db/client";
import { sessions, users } from "@/db/schema";
import { SESSION_COOKIE, SESSION_TTL_SECONDS } from "@/lib/constants/auth";
import { createSessionToken, sha256Hex } from "@/server/auth/crypto";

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

export async function createSession(userId: string) {
  const db = getDb();
  const token = createSessionToken();
  const tokenHash = await sha256Hex(token);
  const id = crypto.randomUUID();
  const hdrs = await headers();

  await db.insert(sessions).values({
    id,
    userId,
    tokenHash,
    expiresAt: expiresAtIso(),
    userAgent: hdrs.get("user-agent"),
    ipAddress: hdrs.get("cf-connecting-ip") ?? hdrs.get("x-forwarded-for"),
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });

  return { sessionId: id };
}

export async function destroySession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    const tokenHash = await sha256Hex(token);
    const db = getDb();
    await db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
  }
  cookieStore.delete(SESSION_COOKIE);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const tokenHash = await sha256Hex(token);
  const db = getDb();
  const now = new Date().toISOString();

  const row = await db
    .select({
      sessionId: sessions.id,
      userId: users.id,
      email: users.email,
      phone: users.phone,
      displayName: users.displayName,
      isActive: users.isActive,
      expiresAt: sessions.expiresAt,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, now)))
    .get();

  if (!row || !row.isActive) {
    if (token) await destroySession();
    return null;
  }

  await db
    .update(sessions)
    .set({ lastSeenAt: now })
    .where(eq(sessions.id, row.sessionId));

  return {
    id: row.userId,
    email: row.email,
    phone: row.phone,
    displayName: row.displayName,
    isActive: row.isActive,
  };
}

export async function requireUser() {
  const user = await getSessionUser();
  if (!user) {
    throw new Error("Unauthorized");
  }
  return user;
}
