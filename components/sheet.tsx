"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";

import { useLanguage } from "@/components/language-provider";

type SheetProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /** Wider dialog on desktop, for forms with a canvas or two columns. */
  wide?: boolean;
};

/**
 * Bottom sheet on phones, centred dialog on desktop. Built on <dialog> so it
 * sits in the top layer, traps focus and closes with Esc for free.
 */
export function Sheet({ open, onClose, title, children, wide = false }: SheetProps) {
  const { t } = useLanguage();
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      document.documentElement.classList.add("sheet-open");
    } else if (!open && dialog.open) {
      dialog.close();
    }
    if (!open) document.documentElement.classList.remove("sheet-open");
  }, [open]);

  useEffect(() => () => document.documentElement.classList.remove("sheet-open"), []);

  return (
    <dialog
      ref={ref}
      className={wide ? "sheet sheet-wide" : "sheet"}
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onMouseDown={(event) => {
        // A press on the backdrop (the dialog element itself) closes it.
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {open ? (
        <div className="sheet-body">
          <span className="sheet-grabber" aria-hidden="true" />
          <header className="sheet-header">
            <h2 id={titleId}>{title}</h2>
            <button type="button" className="icon-button" onClick={onClose} aria-label={t("Cerrar", "Close")}>
              <X size={18} />
            </button>
          </header>
          {children}
        </div>
      ) : null}
    </dialog>
  );
}
