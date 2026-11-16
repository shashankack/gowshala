const FALLBACK_SITE_URL = "https://web-rho-gold-37.vercel.app";

/** Public origin used for canonical URLs, Open Graph, and the sitemap. */
export function getSiteUrl() {
  const raw = process.env.NEXT_PUBLIC_APP_URL?.trim() || FALLBACK_SITE_URL;
  return raw.replace(/\/$/, "");
}

export const SITE_NAME = "Gowshala";

export const SITE_TITLE = "Gowshala — Your gowshala, every day";

export const SITE_DESCRIPTION =
  "Daily gaushala work in one place. Record milk, tasks, the herd, and expenses.";
