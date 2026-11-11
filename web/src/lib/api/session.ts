import { cookies } from "next/headers";

import { SESSION_TTL_SECONDS } from "@/lib/constants/auth";
import { WEB_SESSION_COOKIE } from "@/lib/api/config";

export async function getWebSessionToken(): Promise<string | null> {
  const jar = await cookies();
  return jar.get(WEB_SESSION_COOKIE)?.value ?? null;
}

export async function setWebSessionToken(token: string) {
  const jar = await cookies();
  jar.set(WEB_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearWebSessionToken() {
  const jar = await cookies();
  jar.delete(WEB_SESSION_COOKIE);
}
