import type { Metadata } from "next";
import {
  Plus_Jakarta_Sans,
  DM_Sans,
  Fira_Code,
  Noto_Sans_Devanagari,
} from "next/font/google";
import { I18nProvider } from "@/i18n";
import { SkipLink } from "@/frontend/components/layout/SkipLink";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-display",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-sans",
});

const firaCode = Fira_Code({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-mono",
});

const notoSansDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-devanagari",
});

export const metadata: Metadata = {
  title: "EcoTrack — Water Quality Monitoring & Satellite Insights",
  description:
    "Live ESP32 sensor readings, Sentinel-2 satellite observations, and plain-language water quality reports for local lakes, rivers, and reservoirs.",
};

const THEME_AND_LOCALE_INIT_SCRIPT = `(function(){try{var m=document.cookie.match(/(?:^|; )ecotrack-theme=(dark|light)(?:;|$)/);var t=m?m[1]:(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');if(t==='dark'){document.documentElement.setAttribute('data-theme','dark');}else{document.documentElement.removeAttribute('data-theme');}var l=document.cookie.match(/(?:^|; )ecotrack-locale=(en|hi|mr)(?:;|$)/);if(l){document.documentElement.lang=l[1];}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} ${dmSans.variable} ${firaCode.variable} ${notoSansDevanagari.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_AND_LOCALE_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col bg-bg-page text-text-primary font-sans">
        <I18nProvider>
          <SkipLink />
          {children}
        </I18nProvider>
      </body>
    </html>
  );
}
