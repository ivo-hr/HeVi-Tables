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

type LoginPageProps = {
  searchParams: Promise<{ next?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { t } = await getServerTranslator();
  if (!isSupabaseConfigured()) {
    return <ConfigurationNeeded />;
  }
  const { next } = await searchParams;
  const invited = typeof next === "string" && next.startsWith("/unirse/");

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
          {invited ? (
            <p className="auth-invite-note">
              {t(
                "Te han invitado a un grupo. Entra o crea una cuenta y te lo enseñamos.",
                "You've been invited to a group. Sign in or create an account to see it."
              )}
            </p>
          ) : null}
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
