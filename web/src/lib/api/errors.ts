import { ApiError } from "@/lib/api/client";

/** Message from an API/Worker error, or "" when unknown. */
export function apiErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "";
}

/** True when the Worker rejected the call as unauthenticated or forbidden. */
export function isAuthError(error: unknown): boolean {
  if (error instanceof ApiError) return error.status === 401 || error.status === 403;
  const message = apiErrorMessage(error);
  return message === "Unauthorized" || message === "Forbidden";
}

/** Returns an `errors.*` i18n key from the error, or the fallback key. */
export function apiErrorKey(error: unknown, fallback: string): string {
  const message = apiErrorMessage(error);
  return message.startsWith("errors.") ? message : fallback;
}
