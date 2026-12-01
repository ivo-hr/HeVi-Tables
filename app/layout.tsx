import type { Metadata, Viewport } from "next";

import { LanguageProvider } from "@/components/language-provider";
import { ServiceWorkerRegister } from "@/components/service-worker-register";
import { getAppLocale } from "@/lib/i18n-server";

import "./globals.css";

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
      ? "Private predictions, final results and leaderboards with a memory."
      : "Predicciones privadas, resultados cerrados y ránkings con memoria.";
  return {
    metadataBase: siteUrl(),
    title: {
      default: "HeVi Tables",
      template: "%s · HeVi Tables"
    },
    description,
    applicationName: "HeVi Tables",
    appleWebApp: {
      capable: true,
      statusBarStyle: "black-translucent",
      title: "HeVi"
    },
    // Link previews when an invite is shared in a chat app.
    openGraph: {
      type: "website",
      siteName: "HeVi Tables",
      title: "HeVi Tables",
      description,
      locale: locale === "en" ? "en_GB" : "es_ES",
      images: [{ url: "/brand/logo.png", width: 512, height: 512, alt: "HeVi Tables" }]
    },
    twitter: {
      card: "summary",
      title: "HeVi Tables",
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
    { media: "(prefers-color-scheme: light)", color: "#f4efe5" },
    { media: "(prefers-color-scheme: dark)", color: "#0c120f" }
  ],
  colorScheme: "light dark"
};

export default async function RootLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  const locale = await getAppLocale();
  return (
    <html lang={locale} data-scroll-behavior="smooth">
      <body>
        <LanguageProvider locale={locale}>
          {children}
          <ServiceWorkerRegister />
        </LanguageProvider>
      </body>
    </html>
  );
}
