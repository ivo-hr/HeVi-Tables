import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Fredoka, Nunito } from "next/font/google";

import { BusyOverlay } from "@/components/busy-overlay";
import { LanguageProvider } from "@/components/language-provider";
import { ServiceWorkerRegister } from "@/components/service-worker-register";
import { getAppLocale } from "@/lib/i18n-server";

import "./globals.css";
import "./aero.css";

const nunito = Nunito({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-nunito"
});

const fredoka = Fredoka({
  subsets: ["latin"],
  display: "swap",
  weight: ["500", "600", "700"],
  variable: "--font-fredoka"
});

function siteUrl() {
  try {
    return new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "");
  } catch {
    return undefined;
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getAppLocale();
  const description =
    locale === "en"
      ? "Bets between friends, written down, with a leaderboard."
      : "Apuestas entre amigos, apuntadas y con ranking.";
  return {
    metadataBase: siteUrl(),
    title: {
      default: "Tablazo",
      template: "%s · Tablazo"
    },
    description,
    applicationName: "Tablazo",
    appleWebApp: {
      capable: true,
      statusBarStyle: "black-translucent",
      title: "Tablazo"
    },
    // Link previews when an invite is shared in a chat app.
    openGraph: {
      type: "website",
      siteName: "Tablazo",
      title: "Tablazo",
      description,
      locale: locale === "en" ? "en_GB" : "es_ES",
      images: [{ url: "/brand/logo.png", width: 512, height: 512, alt: "Tablazo" }]
    },
    twitter: {
      card: "summary",
      title: "Tablazo",
      description,
      images: ["/brand/logo.png"]
    },
    formatDetection: {
      telephone: false
    }
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#e8f3df" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1410" }
  ],
  colorScheme: "light dark"
};

export default async function RootLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  const locale = await getAppLocale();
  return (
    <html
      lang={locale}
      data-scroll-behavior="smooth"
      className={`${nunito.variable} ${fredoka.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* Match the system theme before first paint (login included); the
            signed-in app then applies the profile's saved preference. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(!document.documentElement.dataset.theme){document.documentElement.dataset.theme=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}}catch(e){}"
          }}
        />
      </head>
      <body>
        <LanguageProvider locale={locale}>
          {children}
          <ServiceWorkerRegister />
          <Suspense fallback={null}>
            <BusyOverlay />
          </Suspense>
        </LanguageProvider>
      </body>
    </html>
  );
}
