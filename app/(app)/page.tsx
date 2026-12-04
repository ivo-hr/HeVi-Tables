import { UsersRound } from "lucide-react";

import { ConfigurationNeeded } from "@/components/configuration-needed";
import { GroupCard } from "@/components/group-card";
import { AddGroupButton } from "@/components/add-group-button";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getServerTranslator } from "@/lib/i18n-server";
import { requireUser } from "@/lib/supabase/server";

export default async function GroupsHome() {
  const { t } = await getServerTranslator();
  if (!isSupabaseConfigured()) {
    return <ConfigurationNeeded />;
  }

  const { supabase, user } = await requireUser();
  // One round-trip: RLS limits grupos to the user's own groups, and members
  // and tables come embedded for the counts.
  const groupsResult = await supabase
    .from("grupos")
    .select("*, grupo_miembros(user_id, role), tablas(closed)")
    .order("created_at", { ascending: true });

  const groups = groupsResult.data ?? [];
  const hasLoadError = groupsResult.error;

  return (
    <div className="groups-home">
      <header className="home-header">
        <div>
          <h1>{t("Tus grupos", "Your groups")}</h1>
        </div>
        <AddGroupButton />
      </header>

      <section className="my-groups-section" id="mis-grupos">
        {hasLoadError ? (
          <p className="form-message error">
            {t("No se han podido cargar tus grupos. Recarga la página.", "Couldn't load your groups. Reload the page.")}
          </p>
        ) : groups.length ? (
          <div className="groups-grid">
            {groups.map(({ grupo_miembros: members, tablas: groupTables, ...group }) => {
              const membership = members.find((item) => item.user_id === user.id);
              return (
                <GroupCard
                  key={group.id}
                  group={group}
                  role={membership?.role ?? "member"}
                  memberCount={members.length}
                  tableCount={groupTables.length}
                  openTableCount={groupTables.filter((table) => !table.closed).length}
                />
              );
            })}
          </div>
        ) : (
          <div className="empty-groups">
            <UsersRound size={36} />
            <h2>{t("Todavía no tienes grupos", "No groups yet")}</h2>
            <p>{t("Crea uno o pide el código a un amigo.", "Create one, or ask a friend for their code.")}</p>
          </div>
        )}
      </section>

    </div>
  );
}
