import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { WorkerLogin } from "@/features/auth/worker-login";
import { getMe } from "@/lib/api/auth";
import { getSiteUrl, SITE_DESCRIPTION, SITE_NAME } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: SITE_NAME },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/login" },
  openGraph: {
    title: SITE_NAME,
    url: "/login",
    images: [{ url: "/icons/icon-512.png", width: 512, height: 512, alt: SITE_NAME }],
  },
};

export default async function LoginPage() {
  const me = await getMe();
  if (me) {
    if (me.roles.includes("ADMIN") || me.roles.includes("SUPERVISOR")) redirect("/admin");
    if (me.roles.includes("GUEST")) redirect("/guest");
    redirect("/employee/today");
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: SITE_NAME,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    description: SITE_DESCRIPTION,
    url: getSiteUrl(),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <WorkerLogin showEmployee />
    </>
  );
}
