import { and, desc, eq, isNull } from "drizzle-orm";

import { env } from "cloudflare:workers";

import { getDb } from "@/db/client";
import { authOtps, employeeProfiles, users } from "@/db/schema";
import { isIndianMobile, maskMobile, normalizeIndianMobile } from "@/lib/formatting/phone";
import { hashSecret, verifySecret } from "@/server/auth/crypto";
import {
  assertNotRateLimited,
  clearRateLimit,
  recordFailedLogin,
} from "@/server/auth/rate-limit";
import { sendOtpSms, smsConfigured } from "@/server/auth/sms";
import { createSession } from "@/server/auth/session";

const OTP_TTL_MS = 5 * 60 * 1000;
const OTP_RESEND_MS = 45 * 1000;
const OTP_MAX_ATTEMPTS = 5;

function allowDevEcho() {
  const value = (env as unknown as Record<string, string | undefined>).SMS_DEV_ECHO;
  return value === "true" || value === "1";
}

export function resolveLoginPhone(identifier: string) {
  return normalizeIndianMobile(identifier);
}

async function findWorkerByIdentifier(identifier: string) {
  const db = getDb();
  const trimmed = identifier.trim();
  const phone = normalizeIndianMobile(trimmed);

  if (phone && isIndianMobile(phone)) {
    const user = await db.select().from(users).where(eq(users.phone, phone)).get();
    return user ?? null;
  }

  const profile = await db
    .select()
    .from(employeeProfiles)
    .where(eq(employeeProfiles.employeeCode, trimmed.toUpperCase()))
    .get();
  if (!profile) return null;
  return db.select().from(users).where(eq(users.id, profile.userId)).get();
}

async function assertActiveWorker(userId: string) {
  const db = getDb();
  const profile = await db.select().from(employeeProfiles).where(eq(employeeProfiles.userId, userId)).get();
  if (profile && profile.employmentStatus !== "ACTIVE") {
    throw new Error("errors.auth.unknownPhone");
  }
}

export async function requestLoginOtp(identifier: string) {
  const key = `otp:${identifier.trim().toLowerCase()}`;
  await assertNotRateLimited(key);

  const user = await findWorkerByIdentifier(identifier);
  const phone = user?.phone ? normalizeIndianMobile(user.phone) : resolveLoginPhone(identifier);
  if (!user?.isActive || !phone || !isIndianMobile(phone)) {
    await recordFailedLogin(key);
    throw new Error("errors.auth.unknownPhone");
  }
  await assertActiveWorker(user.id);

  const db = getDb();
  const latest = await db
    .select()
    .from(authOtps)
    .where(and(eq(authOtps.phone, phone), isNull(authOtps.consumedAt)))
    .orderBy(desc(authOtps.createdAt))
    .get();
  if (latest && Date.now() - new Date(latest.createdAt).getTime() < OTP_RESEND_MS) {
    throw new Error("errors.auth.otpResendWait");
  }

  const otp = String(crypto.getRandomValues(new Uint32Array(1))[0]! % 1_000_000).padStart(6, "0");
  const now = Date.now();
  const id = crypto.randomUUID();
  await db.insert(authOtps).values({
    id,
    phone,
    userId: user.id,
    codeHash: await hashSecret(otp),
    expiresAt: new Date(now + OTP_TTL_MS).toISOString(),
    attemptCount: 0,
    createdAt: new Date(now).toISOString(),
  });

  try {
    if (smsConfigured()) {
      await sendOtpSms(phone, otp);
    } else if (allowDevEcho()) {
      /* Local only: skip carrier send when SMS_DEV_ECHO=true. */
    } else {
      throw new Error("errors.auth.smsNotConfigured");
    }
  } catch (error) {
    await db.delete(authOtps).where(eq(authOtps.id, id));
    throw error instanceof Error && error.message.startsWith("errors.")
      ? error
      : new Error("errors.auth.smsFailed");
  }

  await clearRateLimit(key);
  return {
    phoneMasked: maskMobile(phone),
    expiresIn: OTP_TTL_MS / 1000,
    otp: smsConfigured() ? undefined : allowDevEcho() ? otp : undefined,
  };
}

export async function verifyLoginOtp(identifier: string, code: string) {
  const key = `otp-verify:${identifier.trim().toLowerCase()}`;
  await assertNotRateLimited(key);

  if (!/^\d{6}$/.test(code)) {
    await recordFailedLogin(key);
    throw new Error("errors.auth.otpInvalid");
  }

  const user = await findWorkerByIdentifier(identifier);
  const phone = user?.phone ? normalizeIndianMobile(user.phone) : resolveLoginPhone(identifier);
  if (!user?.isActive || !phone) {
    await recordFailedLogin(key);
    throw new Error("errors.auth.otpInvalid");
  }

  const db = getDb();
  const row = await db
    .select()
    .from(authOtps)
    .where(and(eq(authOtps.phone, phone), eq(authOtps.userId, user.id), isNull(authOtps.consumedAt)))
    .orderBy(desc(authOtps.createdAt))
    .get();

  if (!row) {
    await recordFailedLogin(key);
    throw new Error("errors.auth.otpInvalid");
  }
  if (new Date(row.expiresAt).getTime() < Date.now()) {
    await recordFailedLogin(key);
    throw new Error("errors.auth.otpExpired");
  }
  if (row.attemptCount >= OTP_MAX_ATTEMPTS) {
    await recordFailedLogin(key);
    throw new Error("errors.auth.tooManyLoginAttempts");
  }

  const ok = await verifySecret(code, row.codeHash);
  if (!ok) {
    await db
      .update(authOtps)
      .set({ attemptCount: row.attemptCount + 1 })
      .where(eq(authOtps.id, row.id));
    await recordFailedLogin(key);
    throw new Error("errors.auth.otpInvalid");
  }

  await db
    .update(authOtps)
    .set({ consumedAt: new Date().toISOString() })
    .where(eq(authOtps.id, row.id));
  await clearRateLimit(key);
  await createSession(user.id);
  return { userId: user.id, displayName: user.displayName };
}
