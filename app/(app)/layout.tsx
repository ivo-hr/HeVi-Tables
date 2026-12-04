import { AppShell } from "@/components/app-shell";
import { getServerTranslator } from "@/lib/i18n-server";
import { buildNavGroups, NAV_LIMIT } from "@/lib/nav-groups";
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
  // RLS limits groups and tables to the ones this user belongs to. The menu
  // only shows each group's newest tables, so only those are fetched.
  const [profileResult, notificationsResult, groupsResult] = await Promise.all([
    supabase.from("perfiles").select("*").eq("id", user.id).maybeSingle(),
    supabase
      .from("notificaciones")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("grupos")
      .select("id, name, mark, created_at, tablas(id, name, group_id, closed, created_at)")
      .order("created_at", { referencedTable: "tablas", ascending: false })
      .limit(NAV_LIMIT, { referencedTable: "tablas" })
  ]);
  const groups = groupsResult.data ?? [];
  const navGroups = buildNavGroups(
    groups,
    groups.flatMap((group) => group.tablas)
  );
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
      navGroups={navGroups}
    >
      {children}
    </AppShell>
  );
}
