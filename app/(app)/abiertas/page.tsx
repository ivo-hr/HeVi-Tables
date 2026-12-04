import type { Metadata } from "next";
import { Layers3, Plus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { ConfigurationNeeded } from "@/components/configuration-needed";
import { formatDate } from "@/lib/format";
import { getServerTranslator } from "@/lib/i18n-server";
import { closingState, sortOpenTables } from "@/lib/open-tables";
import { stableToneClass } from "@/lib/presentation";
import { isResizableStorageImage } from "@/lib/storage-image";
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
  // RLS limits tablas to the user's groups, so one query brings the open
  // tables with their group name and entry count. The membership count only
  // picks the empty-state message.
  const [membershipsResult, tablesResult] = await Promise.all([
    supabase
      .from("grupo_miembros")
      .select("group_id", { count: "exact", head: true })
      .eq("user_id", user.id),
    supabase
      .from("tablas")
      .select(
        "id, name, group_id, design_url, scheduled_close_date, created_at, grupo:grupos(name), tabla_filas(count)"
      )
      .eq("closed", false)
  ]);
  const hasGroups = (membershipsResult.count ?? 0) > 0;
  const tables = sortOpenTables(tablesResult.data ?? []);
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

      {membershipsResult.error || tablesResult.error ? (
        <p className="form-message error">
          {t("No se han podido cargar las tablas. Recarga la página.", "Couldn't load the tables. Reload the page.")}
        </p>
      ) : tables.length ? (
        <ul className="open-table-list">
          {tables.map((table) => {
            const group = table.grupo;
            const count = table.tabla_filas[0]?.count ?? 0;
            const closing = closingLabel(table.scheduled_close_date);
            const href = `/grupos/${table.group_id}/tablas/${table.id}`;
            return (
              <li key={table.id} className={`open-table ${stableToneClass(`table:${table.id}`)}`}>
                <Link href={href} className="open-table-main">
                  <span className="open-table-art" aria-hidden="true">
                    {table.design_url ? (
                      // 60 px thumbnail of the 512 px cover.
                      <Image
                        src={table.design_url}
                        alt=""
                        width={60}
                        height={60}
                        unoptimized={!isResizableStorageImage(table.design_url)}
                      />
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
            {hasGroups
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
