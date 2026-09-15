import type { CSSProperties, ReactNode } from "react";
import type { Metadata } from "next";
import { DM_Sans, Syne } from "next/font/google";

import { ThemeProvider, themeBootScript } from "@/components/theme/theme-provider";
import { getDictionary } from "@/i18n/get-dictionary";
import { LocaleProvider } from "@/i18n/locale-provider";
import { getLocale } from "@/i18n/server";

import "./globals.css";

const syne = Syne({
  subsets: ["latin"],
  variable: "--font-syne",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Gowshala",
  description: "Farm operations platform",
};

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);

  const fontVars = {
    "--font-display": "var(--font-syne), ui-sans-serif, system-ui, sans-serif",
    "--font-body": "var(--font-dm-sans), ui-sans-serif, system-ui, sans-serif",
  } as CSSProperties;

  return (
    <html
      lang={locale}
      className={`${syne.variable} ${dmSans.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body className="min-h-dvh antialiased" style={fontVars}>
        <LocaleProvider locale={locale} dictionary={dictionary}>
          <ThemeProvider>{children}</ThemeProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
