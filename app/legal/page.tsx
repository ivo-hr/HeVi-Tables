import type { Metadata } from "next";
import Link from "next/link";

import { LegalDisclosure } from "@/components/legal-disclosure";
import { getServerTranslator } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslator();
  return {
    title: t("Privacidad y condiciones", "Privacy and terms"),
    description: t(
      "Privacidad, cookies y condiciones de Tablazo.",
      "Tablazo privacy, cookies and terms."
    )
  };
}

export default async function LegalPage() {
  const { t } = await getServerTranslator();
  return (
    <main className="legal-page">
      <Link href="/login" className="brand" aria-label={t("Volver a Tablazo", "Back to Tablazo")}>
        <span className="brand-mark" aria-hidden="true">
          <img src="/brand/logo-256.webp" alt="" width={256} height={256} fetchPriority="high" />
        </span>
        <span>
          <strong>Tablazo</strong>
        </span>
      </Link>
      <LegalDisclosure />
    </main>
  );
}
