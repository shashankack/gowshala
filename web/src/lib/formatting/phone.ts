/** Indian mobile numbers stored as 10 digits. */

export function normalizeIndianMobile(raw: string) {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  if (digits.length === 10) return digits;
  return null;
}

export function isIndianMobile(phone: string) {
  return /^[6-9]\d{9}$/.test(phone);
}

export function toE164India(phone10: string) {
  return `+91${phone10}`;
}

export function maskMobile(phone10: string) {
  if (phone10.length < 4) return phone10;
  return `${phone10.slice(0, 2)}******${phone10.slice(-2)}`;
}
