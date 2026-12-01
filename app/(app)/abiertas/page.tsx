import type { Metadata } from "next";
import { Layers3, Plus } from "lucide-react";
import Link from "next/link";

import { ConfigurationNeeded } from "@/components/configuration-needed";
import { formatDate } from "@/lib/format";
import { getServerTranslator } from "@/lib/i18n-server";
import { closingState, sortOpenTables } from "@/lib/open-tables";
import { stableToneClass } from "@/lib/presentation";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { requireUser } from "@/lib/supabase/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslator();
  return { title: t("Abiertas", "Open tables") };
}

// The group is in Spain; "today" follows Madrid time, not the server's UTC.
function todayKey() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date());
}

export default async function OpenTablesPage() {
  const { locale, t } = await getServerTranslator();
  if (!isSupabaseConfigured()) {
    return <ConfigurationNeeded />;
  }

  const { supabase, user } = await requireUser();
  const { data: memberships } = await supabase
    .from("grupo_miembros")
    .select("group_id")
    .eq("user_id", user.id);
  const groupIds = (memberships ?? []).map((membership) => membership.group_id);

  const [groupsResult, tablesResult] = groupIds.length
    ? await Promise.all([
        supabase.from("grupos").select("id, name, mark").in("id", groupIds),
        supabase
          .from("tablas")
          .select("id, name, group_id, design_url, scheduled_close_date, created_at")
          .in("group_id", groupIds)
          .eq("closed", false)
      ])
    : [
        { data: [], error: null },
        { data: [], error: null }
      ];

  const tables = sortOpenTables(tablesResult.data ?? []);
  const tableIds = tables.map((table) => table.id);
  const rowsResult = tableIds.length
    ? await supabase.from("tabla_filas").select("table_id").in("table_id", tableIds)
    : { data: [], error: null };

  const groups = new Map((groupsResult.data ?? []).map((group) => [group.id, group]));
  const rowCounts = new Map<string, number>();
  for (const row of rowsResult.data ?? []) {
    rowCounts.set(row.table_id, (rowCounts.get(row.table_id) ?? 0) + 1);
  }
  const today = todayKey();

  const closingLabel = (scheduled: string | null) => {
    const state = closingState(scheduled, today);
    switch (state.kind) {
      case "none":
        return { text: t("Sin fecha", "No date"), urgent: false };
      case "past":
        return { text: `${t("Debía cerrar el", "Was due")} ${formatDate(scheduled, locale)}`, urgent: true };
      case "today":
        return { text: t("Cierra hoy", "Closes today"), urgent: true };
      case "tomorrow":
        return { text: t("Cierra mañana", "Closes tomorrow"), urgent: true };
      default:
        return { text: `${t("Cierra el", "Closes")} ${formatDate(scheduled, locale)}`, urgent: false };
    }
  };

  return (
    <div className="open-tables-page">
      <header className="home-header">
        <div>
          <h1>{t("Abiertas", "Open tables")}</h1>
        </div>
      </header>

      {groupsResult.error || tablesResult.error || rowsResult.error ? (
        <p className="form-message error">
          {t("No se han podido cargar las tablas. Recarga la página.", "Couldn't load the tables. Reload the page.")}
        </p>
      ) : tables.length ? (
        <ul className="open-table-list">
          {tables.map((table) => {
            const group = groups.get(table.group_id ?? "");
            const count = rowCounts.get(table.id) ?? 0;
            const closing = closingLabel(table.scheduled_close_date);
            const href = `/grupos/${table.group_id}/tablas/${table.id}`;
            return (
              <li key={table.id} className={`open-table ${stableToneClass(`table:${table.id}`)}`}>
                <Link href={href} className="open-table-main">
                  <span className="open-table-art" aria-hidden="true">
                    {table.design_url ? (
                      // Public Storage URL; next/image is not configured for it.
                      <img src={table.design_url} alt="" loading="lazy" />
                    ) : (
                      <span>{table.name.slice(0, 1)}</span>
                    )}
                  </span>
                  <span className="open-table-copy">
                    <strong>{table.name}</strong>
                    <small>
                      {group?.name ?? ""} · {count} {count === 1 ? t("registro", "entry") : t("registros", "entries")}
                    </small>
                    <small className={closing.urgent ? "open-table-due urgent" : "open-table-due"}>
                      {closing.text}
                    </small>
                  </span>
                </Link>
                <Link
                  href={`${href}?nuevo=1`}
                  className="icon-button open-table-add"
                  aria-label={`${t("Añadir registro en", "Add an entry to")} ${table.name}`}
                  title={t("Añadir registro", "Add entry")}
                >
                  <Plus size={20} />
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="empty-groups">
          <Layers3 size={36} />
          <h2>{t("No hay tablas abiertas", "No open tables")}</h2>
          <p>
            {groupIds.length
              ? t("Crea una desde cualquiera de tus grupos.", "Create one from any of your groups.")
              : t("Primero únete a un grupo o crea uno.", "Join or create a group first.")}
          </p>
          <Link href="/" className="secondary-button compact-button">
            {t("Ir a mis grupos", "Go to my groups")}
          </Link>
        </div>
      )}
    </div>
  );
}
