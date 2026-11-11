export function getApiBaseUrl() {
  const url = process.env.API_BASE_URL?.replace(/\/$/, "");
  if (!url) {
    throw new Error("API_BASE_URL is not configured");
  }
  return url;
}

export function getPublicApiBaseUrl() {
  return (
    process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") ||
    process.env.API_BASE_URL?.replace(/\/$/, "") ||
    ""
  );
}

export const WEB_SESSION_COOKIE = "gowshala_web_session";
