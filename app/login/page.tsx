import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthForm } from "@/components/auth-form";
import { ConfigurationNeeded } from "@/components/configuration-needed";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getServerTranslator } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslator();
  return { title: t("Entrar", "Sign in") };
}

export default async function LoginPage() {
  const { t } = await getServerTranslator();
  if (!isSupabaseConfigured()) {
    return <ConfigurationNeeded />;
  }

  return (
    <main className="auth-page">
      <section className="auth-story">
        <div className="brand auth-brand">
          <span className="brand-mark" aria-hidden="true">
            <img src="/brand/logo-256.webp" alt="" width={256} height={256} fetchPriority="high" />
          </span>
          <span>
            <strong>Tablazo</strong>
          </span>
        </div>
        <div className="auth-story-copy">
          <h1>
            {t("Se acabó el", "No more")}
            <br />
            <em>{t("«yo no dije eso».", "“I never said that.”")}</em>
          </h1>
          <p>{t("Apuestas entre amigos, apuntadas y con ranking.", "Bets between friends, written down, with a leaderboard.")}</p>
        </div>
      </section>
      <section className="auth-access">
        <div className="auth-access-heading">
          <h2>{t("Entra", "Sign in")}</h2>
        </div>
        <Suspense fallback={<div className="auth-panel skeleton-panel" />}>
          <AuthForm />
        </Suspense>
        <small className="auth-privacy">
          {t("Al entrar aceptas las", "By signing in you accept the")}{" "}
          <a href="/legal">{t("condiciones y la política de privacidad", "terms and privacy policy")}</a>.
        </small>
      </section>
    </main>
  );
}
