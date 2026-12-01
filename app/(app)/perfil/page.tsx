import type { Metadata } from "next";

import { ConfigurationNeeded } from "@/components/configuration-needed";
import { AppearanceSettings } from "@/components/appearance-settings";
import { DeviceNotificationSettings } from "@/components/device-notification-settings";
import { LanguageSettings } from "@/components/language-settings";
import { LegalDisclosure } from "@/components/legal-disclosure";
import { ProfileCard } from "@/components/profile-form";
import { SettingsList } from "@/components/settings-list";
import { getServerTranslator } from "@/lib/i18n-server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { requireUser } from "@/lib/supabase/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslator();
  return { title: t("Ajustes", "Settings") };
}

export default async function ProfilePage() {
  const { t } = await getServerTranslator();
  if (!isSupabaseConfigured()) {
    return <ConfigurationNeeded />;
  }

  const { supabase, user } = await requireUser();
  const { data: profile } = await supabase
    .from("perfiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile) {
    return (
      <section className="profile-card">
        <p className="form-message error">
          {t(
            "No hay perfil. Aplica la migración de Supabase y vuelve a entrar.",
            "No profile found. Apply the Supabase migration and sign in again."
          )}
        </p>
      </section>
    );
  }

  const themeLabel =
    profile.theme_preference === "dark"
      ? t("Oscuro", "Dark")
      : profile.theme_preference === "light"
        ? t("Claro", "Light")
        : t("Sistema", "System");

  return (
    <div className="narrow-page profile-page">
      <h1 className="visually-hidden">{t("Perfil", "Profile")}</h1>
      <ProfileCard profile={profile} email={user.email ?? ""} />
      <SettingsList
        themeLabel={themeLabel}
        sections={{
          apariencia: (
            <AppearanceSettings
              initialTheme={profile.theme_preference}
              initialAccent={profile.accent_color}
            />
          ),
          idioma: <LanguageSettings />,
          avisos: <DeviceNotificationSettings />,
          legal: <LegalDisclosure />
        }}
      />
    </div>
  );
}
