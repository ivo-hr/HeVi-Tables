import { AppShell } from "@/components/app-shell";
import { getServerTranslator } from "@/lib/i18n-server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { requireUser } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

export default async function ProtectedLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  const { t } = await getServerTranslator();
  if (!isSupabaseConfigured()) {
    return children;
  }

  const { supabase, user } = await requireUser();
  const [profileResult, notificationsResult] = await Promise.all([
    supabase.from("perfiles").select("*").eq("id", user.id).maybeSingle(),
    supabase
      .from("notificaciones")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(30)
  ]);
  const data = profileResult.data;

  const fallbackName =
    user.user_metadata.full_name ??
    user.user_metadata.username ??
    user.email?.split("@")[0] ??
    t("Amigo", "Friend");
  const profile: Profile =
    data ??
    ({
      id: user.id,
      username: String(fallbackName).slice(0, 30),
      avatar_url: null,
      theme_preference: "system",
      accent_color: "emerald",
      locale: "es",
      created_at: new Date(0).toISOString(),
      updated_at: new Date(0).toISOString()
    } satisfies Profile);

  return (
    <AppShell
      profile={profile}
      userId={user.id}
      notifications={notificationsResult.data ?? []}
    >
      {children}
    </AppShell>
  );
}
