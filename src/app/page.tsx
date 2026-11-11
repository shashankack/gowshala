import { redirect } from "next/navigation";

/**
 * HTML UI has moved to the Vercel app (`web/`).
 * The Worker remains JSON API + legacy asset host.
 */
export default function Home() {
  redirect("/api/v1");
}
