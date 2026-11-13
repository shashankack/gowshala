import type { CSSProperties, ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import { Fraunces, Inter, Mukta, Noto_Sans_Kannada } from "next/font/google";

import { NavigationProgress } from "@/components/layout/navigation-progress";
import {
  ThemeProvider,
  themeBootScript,
} from "@/components/theme/theme-provider";
import { getDictionary } from "@/i18n/get-dictionary";
import { LocaleProvider } from "@/i18n/locale-provider";
import { getLocale } from "@/i18n/server";

import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const mukta = Mukta({
  subsets: ["latin", "devanagari"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mukta",
  display: "swap",
});

const kannada = Noto_Sans_Kannada({
  subsets: ["kannada"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-kannada",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Gowshala - Your gaushala, every day",
  description: "Daily gaushala work, cow-wise records, every day.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f6f0e4",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);

  const fontVars = {
    "--font-display":
      "var(--font-fraunces), var(--font-mukta), var(--font-kannada), Georgia, serif",
    "--font-body":
      "var(--font-inter), var(--font-mukta), var(--font-kannada), system-ui, sans-serif",
  } as CSSProperties;

  return (
    <html
      lang={locale}
      className={`${fraunces.variable} ${inter.variable} ${mukta.variable} ${kannada.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body className="min-h-dvh antialiased" style={fontVars}>
        <LocaleProvider locale={locale} dictionary={dictionary}>
          <ThemeProvider>
            <NavigationProgress />
            {children}
          </ThemeProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
