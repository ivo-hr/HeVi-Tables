import type { Metadata } from "next";
import {
  CalendarDays,
  ChevronLeft,
  Crown,
  Hash,
  LockKeyhole,
  SlidersHorizontal,
  TextQuote
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ConfigurationNeeded } from "@/components/configuration-needed";
import { RowEditor } from "@/components/row-editor";
import { TableSettingsForm } from "@/components/table-settings-form";
import { formatDate, pointSystemLabel } from "@/lib/format";
import { getServerTranslator } from "@/lib/i18n-server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { requireUser } from "@/lib/supabase/server";

type TablePageProps = {
  params: Promise<{ id: string; tableId: string }>;
};

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslator();
  return { title: t("Detalle de tabla", "Table details") };
}

export default async function TablePage({ params }: TablePageProps) {
  const { locale, t } = await getServerTranslator();
  if (!isSupabaseConfigured()) {
    return <ConfigurationNeeded />;
  }

  const { id: groupId, tableId: id } = await params;
  if (
    !/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(groupId) ||
    !/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(id)
  ) {
    notFound();
  }

  const { supabase, user } = await requireUser();
  const [groupResult, tableResult, rowsResult, membershipsResult] =
    await Promise.all([
      supabase.from("grupos").select("id, name").eq("id", groupId).maybeSingle(),
      supabase
        .from("tablas")
        .select("*")
        .eq("id", id)
        .eq("group_id", groupId)
        .maybeSingle(),
      supabase
        .from("tabla_filas")
        .select("*")
        .eq("table_id", id)
        .order("created_at", { ascending: true }),
      // Profiles come embedded, saving a second round-trip.
      supabase
        .from("grupo_miembros")
        .select("user_id, perfil:perfiles(*)")
        .eq("group_id", groupId)
    ]);

  if (groupResult.error || !groupResult.data || tableResult.error || !tableResult.data) {
    notFound();
  }

  const memberships = membershipsResult.data ?? [];
  const memberIds = memberships.map((member) => member.user_id);
  const memberProfiles = memberships
    .flatMap((member) => (member.perfil ? [member.perfil] : []))
    .sort((a, b) => a.username.localeCompare(b.username, locale));
  const table = tableResult.data;
  const rows = rowsResult.data ?? [];
  const formerIds = [...new Set(rows.flatMap((row) => row.user_ids))].filter(
    (userId) => !memberIds.includes(userId)
  );
  const evidencePaths = rows.flatMap((row) => row.evidence_paths);
  // Both depend only on the rows, so they run side by side.
  const [formerResult, evidenceResult] = await Promise.all([
    formerIds.length
      ? supabase.from("perfiles").select("*").in("id", formerIds)
      : Promise.resolve({ data: [], error: null }),
    evidencePaths.length
      ? supabase.storage
          .from("tabla_evidencias")
          .createSignedUrls(evidencePaths, 60 * 60)
      : Promise.resolve({ data: [], error: null })
  ]);
  const evidenceUrls = Object.fromEntries(
    (evidenceResult.data ?? []).flatMap((item) =>
      item.signedUrl ? [[item.path, item.signedUrl]] : []
    )
  );
  const profiles = [...memberProfiles, ...(formerResult.data ?? [])];
  const isMember = memberIds.includes(user.id);
  const isCreator = table.creator_id === user.id;
  const editable = isMember && !table.closed;

  return (
    <div className="narrow-page table-detail-page">
      <Link href={`/grupos/${groupId}#tablas`} className="back-link">
        <ChevronLeft size={17} />
        {t("Volver a", "Back to")} {groupResult.data.name}
      </Link>
      <header className="table-detail-header">
        <div className="detail-art">
          {table.design_url ? (
            <Image
              src={table.design_url}
              alt={`${t("Portada de", "Cover for")} ${table.name}`}
              fill
              preload
              sizes="(max-width: 700px) 100vw, 420px"
              unoptimized
            />
          ) : (
            <span>{table.name.slice(0, 1)}</span>
          )}
        </div>
        <div className="detail-copy">
          <span className={table.closed ? "status closed" : "status open"}>
            {table.closed ? <LockKeyhole size={12} /> : null}
            {table.closed ? t("Cerrada", "Closed") : t("Abierta", "Open")}
          </span>
          <div className="detail-title-row">
            <h1>{table.name}</h1>
            {isCreator ? <TableSettingsForm table={table} hasRows={rows.length > 0} /> : null}
          </div>
          {table.description ? (
            <p className="table-description">{table.description}</p>
          ) : null}
          <div className="detail-stats">
            <span>
              <SlidersHorizontal size={16} />
              <b>{pointSystemLabel(table.point_system, locale)}</b>
            </span>
            <span>
              <Crown size={16} />
              <b>{table.max_point}</b> {t("puntos máx.", "max points")}
            </span>
            <span>
              {table.info_format === "number" ? <Hash size={16} /> : <TextQuote size={16} />}
              <b>{table.info_format === "number" ? t("Número", "Number") : t("Texto", "Text")}</b>
              {table.info_format === "number"
                ? table.number_sort_order === "asc"
                  ? t(" · ascendente", " · ascending")
                  : t(" · descendente", " · descending")
                : null}
            </span>
            <span>
              <CalendarDays size={16} />
              {table.scheduled_close_date
                ? `${t("Prevista", "Due")} ${formatDate(table.scheduled_close_date, locale)}`
                : `${t("Creada", "Created")} ${formatDate(table.created_at, locale)}`}
            </span>
            {table.closed_date ? (
              <span>
                <LockKeyhole size={16} />
                {t("Cerrada", "Closed")} {formatDate(table.closed_date, locale)}
              </span>
            ) : null}
          </div>
        </div>
      </header>

      <section className="rows-section">
        <div className="section-title-row">
          <h2>{rows.length ? `${rows.length} ${rows.length === 1 ? t("registro", "entry") : t("registros", "entries")}` : t("Sin registros", "No entries")}</h2>
          {table.closed ? (
            <span className="creator-badge"><LockKeyhole size={13} /> {t("Ya no se toca", "Hands off")}</span>
          ) : null}
        </div>
        {rowsResult.error || membershipsResult.error || evidenceResult.error ? (
          <p className="form-message error">{t("No se han podido cargar los registros.", "Couldn't load the entries.")}</p>
        ) : (
          <RowEditor
            table={table}
            rows={rows}
            profiles={profiles}
            editable={editable}
            isCreator={isCreator}
            evidenceUrls={evidenceUrls}
          />
        )}
      </section>

    </div>
  );
}
