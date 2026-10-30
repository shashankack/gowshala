import { env } from "cloudflare:workers";

import { toE164India } from "@/lib/formatting/phone";

function secret(name: string) {
  const bag = env as unknown as Record<string, string | undefined>;
  const value = bag[name];
  return typeof value === "string" && value.trim() ? value.trim() : "";
}

export function smsConfigured() {
  return Boolean(secret("TEXTBEE_API_KEY"));
}

export async function sendOtpSms(phone10: string, otp: string) {
  if (!smsConfigured()) throw new Error("errors.auth.smsNotConfigured");
  await sendTextbee(phone10, otp);
}

async function sendTextbee(phone10: string, otp: string) {
  const payload: {
    recipients: string[];
    message: string;
    deviceId?: string;
  } = {
    recipients: [toE164India(phone10)],
    message: `Your Gowshala login code is ${otp}. It expires in 5 minutes.`,
  };
  const deviceId = secret("TEXTBEE_DEVICE_ID");
  if (deviceId) payload.deviceId = deviceId;

  const res = await fetch("https://api.textbee.dev/api/v1/gateway/send-sms", {
    method: "POST",
    headers: {
      "x-api-key": secret("TEXTBEE_API_KEY"),
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("errors.auth.smsFailed");
  const body = (await res.json().catch(() => ({}))) as {
    data?: { success?: boolean };
    success?: boolean;
  };
  if (body.data?.success === false || body.success === false) {
    throw new Error("errors.auth.smsFailed");
  }
}
