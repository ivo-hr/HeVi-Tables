"use client";

import { useRef, useState, useTransition } from "react";
import { CalendarClock, Ellipsis, ImagePlus, LoaderCircle, Save } from "lucide-react";
import { useRouter } from "next/navigation";

import { updateTableSettingsAction } from "@/app/actions/tables";
import { useLanguage } from "@/components/language-provider";
import { CloseTableButton } from "@/components/row-editor";
import { Sheet } from "@/components/sheet";
import {
  TableCoverEditor,
  type TableCoverEditorHandle
} from "@/components/table-cover-editor";
import { SelectField } from "@/components/select-field";
import type {
  ActionResult,
  EntryInfoFormat,
  NumberSortOrder,
  Table
} from "@/lib/types";

type TableSettingsFormProps = {
  table: Pick<
    Table,
    | "id"
    | "description"
    | "scheduled_close_date"
    | "closed"
    | "design_url"
    | "info_format"
    | "number_sort_order"
  >;
  hasRows: boolean;
};

const infoFormatOptions = [
  { value: "text", label: "Texto", description: "Una nota breve por registro." },
  { value: "number", label: "Número", description: "Un número por registro. Comparable, a ser posible." }
] as const;

const numberOrderOptions = [
  { value: "desc", label: "Descendente", description: "De mayor a menor." },
  { value: "asc", label: "Ascendente", description: "De menor a mayor." }
] as const;

export function TableSettingsForm({ table, hasRows }: TableSettingsFormProps) {
  const { t } = useLanguage();
  const router = useRouter();
  const coverRef = useRef<TableCoverEditorHandle>(null);
  const [state, setState] = useState<ActionResult>({ ok: false });
  const [infoFormat, setInfoFormat] = useState<EntryInfoFormat>(table.info_format);
  const [numberOrder, setNumberOrder] = useState<NumberSortOrder>(
    table.number_sort_order ?? "desc"
  );
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className="icon-button table-menu-button"
        onClick={() => setOpen(true)}
        aria-label={t("Ajustes de la tabla", "Table settings")}
        title={t("Ajustes de la tabla", "Table settings")}
      >
        <Ellipsis size={20} />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={t("Ajustes de la tabla", "Table settings")} wide>
      <form
        className="table-settings-form"
        onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          startTransition(async () => {
            try {
              const formData = new FormData(form);
              const cover = await coverRef.current?.exportCover();
              if (cover) formData.set("design", cover);
              const result = await updateTableSettingsAction(formData);
              setState(result);
              if (result.ok) {
                router.refresh();
                setOpen(false);
              }
            } catch {
              setState({ ok: false, message: t("No se pudieron guardar los ajustes.", "Couldn't save the settings.") });
            }
          });
        }}
      >
        <input type="hidden" name="table_id" value={table.id} />
        <section className="settings-date-block">
          <span className="settings-block-icon">
            <CalendarClock size={19} />
          </span>
          <div>
            <label className="field">
              <span>{t("Descripción breve", "Short description")}</span>
              <textarea
                name="description"
                defaultValue={table.description ?? ""}
                maxLength={280}
                rows={4}
                placeholder={t("Explica la tabla sin redactar unos estatutos.", "Explain the table without drafting a constitution.")}
              />
              <small className="field-help">{t("280 caracteres. No es una novela.", "280 characters. Not a novel.")}</small>
            </label>
            <div className="field settings-format-field">
              <span>{t("Información de los registros", "Entry information")}</span>
              <SelectField
                name="infoFormat"
                value={infoFormat}
                options={infoFormatOptions.map((option) => ({ ...option, label: option.value === "text" ? t("Texto", "Text") : t("Número", "Number"), description: option.value === "text" ? t("Una nota breve por registro.", "A short note per entry.") : t("Un número por registro. Comparable, a ser posible.", "One number per entry. Comparable, ideally.") }))}
                onValueChange={(value) => setInfoFormat(value as EntryInfoFormat)}
                ariaLabel={t("Formato de información", "Information format")}
                disabled={hasRows}
              />
              {hasRows ? (
                <small className="field-help">
                  {t("Ya hay registros. El formato no se toca.", "There are entries already. The format stays.")}
                </small>
              ) : null}
            </div>
            {infoFormat === "number" ? (
              <div className="field settings-format-field">
                <span>{t("Orden de la cantidad", "Quantity order")}</span>
                <SelectField
                  name="numberSortOrder"
                  value={numberOrder}
                  options={numberOrderOptions.map((option) => ({ ...option, label: option.value === "desc" ? t("Descendente", "Descending") : t("Ascendente", "Ascending"), description: option.value === "desc" ? t("De mayor a menor.", "Highest to lowest.") : t("De menor a mayor.", "Lowest to highest.") }))}
                  onValueChange={(value) => setNumberOrder(value as NumberSortOrder)}
                  ariaLabel={t("Orden numérico", "Numeric order")}
                  disabled={hasRows}
                />
              </div>
            ) : (
              <input type="hidden" name="numberSortOrder" value={numberOrder} />
            )}
            <label className="field">
              <span>{t("Fecha prevista de cierre", "Planned closing date")}</span>
              <input
                name="scheduledCloseDate"
                type="date"
                defaultValue={table.scheduled_close_date ?? ""}
              />
              <small className="field-help">
                {table.closed
                  ? t("Orientativa. No cambia nada de lo ya calculado.", "Just a guide. Doesn't change what's already scored.")
                  : t("Opcional. No cierra nada sola.", "Optional. It won't close anything by itself.")}
              </small>
            </label>
          </div>
        </section>
        <section className="settings-drawing-block">
          <div className="settings-block-heading">
            <span className="settings-block-icon">
              <ImagePlus size={19} />
            </span>
            <div>
              <strong>{t("Nueva portada", "New cover")}</strong>
              <small>{t("Si no tocas nada, se queda la de ahora.", "Leave it alone and the current one stays.")}</small>
            </div>
          </div>
          <TableCoverEditor ref={coverRef} currentUrl={table.design_url} />
        </section>
        {state.message ? (
          <p className={state.ok ? "form-message success" : "form-message error"}>
            {state.message}
          </p>
        ) : null}
        <button className="primary-button settings-save-button" disabled={pending}>
          {pending ? <LoaderCircle className="spin" size={18} /> : <Save size={18} />}
          {pending ? t("Guardando…", "Saving…") : t("Guardar ajustes", "Save settings")}
        </button>
      </form>
      {table.closed ? null : <CloseTableButton table={table} />}
      </Sheet>
    </>
  );
}
