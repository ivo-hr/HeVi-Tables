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
  const membershipsResult = await supabase
    .from("grupo_miembros")
    .select("*")
    .eq("user_id", user.id)
    .order("joined_at", { ascending: true });

  const memberships = membershipsResult.data ?? [];
  const groupIds = memberships.map((membership) => membership.group_id);
  const [groupsResult, allMembersResult, tablesResult] = groupIds.length
    ? await Promise.all([
        supabase
          .from("grupos")
          .select("*")
          .in("id", groupIds)
          .order("created_at", { ascending: true }),
        supabase
          .from("grupo_miembros")
          .select("group_id, user_id")
          .in("group_id", groupIds),
        supabase
          .from("tablas")
          .select("id, group_id, closed")
          .in("group_id", groupIds)
      ])
    : [
        { data: [], error: null },
        { data: [], error: null },
        { data: [], error: null }
      ];

  const groups = groupsResult.data ?? [];
  const allMembers = allMembersResult.data ?? [];
  const tables = tablesResult.data ?? [];
  const hasLoadError =
    membershipsResult.error || groupsResult.error || allMembersResult.error || tablesResult.error;

  return (
    <div className="groups-home">
      <header className="home-header">
        <div>
          <h1>{t("Tus grupos", "Your groups")}</h1>
          <p>{t("Amistades puestas a prueba con puntos.", "Friendships, stress-tested with points.")}</p>
        </div>
        <AddGroupButton />
      </header>

      <section className="my-groups-section" id="mis-grupos">
        {hasLoadError ? (
          <p className="form-message error">
            {t("Los grupos no han querido cargar. Recarga y cruza los dedos.", "Groups refused to load. Refresh and cross your fingers.")}
          </p>
        ) : groups.length ? (
          <div className="groups-grid">
            {groups.map((group) => {
              const membership = memberships.find((item) => item.group_id === group.id);
              const groupTables = tables.filter((table) => table.group_id === group.id);
              return (
                <GroupCard
                  key={group.id}
                  group={group}
                  role={membership?.role ?? "member"}
                  memberCount={allMembers.filter((item) => item.group_id === group.id).length}
                  tableCount={groupTables.length}
                  openTableCount={groupTables.filter((table) => !table.closed).length}
                />
              );
            })}
          </div>
        ) : (
          <div className="empty-groups">
            <UsersRound size={36} />
            <h2>{t("Ni un grupo. Qué paz.", "No groups. How peaceful.")}</h2>
            <p>{t("Crea uno o pide un código a alguien con más vida social.", "Make one, or beg someone more popular for a code.")}</p>
          </div>
        )}
      </section>

    </div>
  );
}
