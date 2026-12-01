"use client";

import { LoaderCircle, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

import { deleteAccountAction } from "@/app/actions/account";
import { useBlockingPending } from "@/components/busy-overlay";
import { useLanguage } from "@/components/language-provider";
import type { ActionResult } from "@/lib/types";

export function DeleteAccount() {
  const { locale, t } = useLanguage();
  const word = locale === "en" ? "DELETE" : "BORRAR";
  const [typed, setTyped] = useState("");
  const [state, setState] = useState<ActionResult>({ ok: false });
  const [pending, startTransition] = useTransition();
  useBlockingPending(pending);
  const ready = typed.trim().toUpperCase() === word;

  return (
    <form
      className="sheet-form delete-account"
      onSubmit={(event) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        startTransition(async () => {
          const result = await deleteAccountAction(formData);
          if (result.redirectTo) {
            // Full reload: drop every cached page of the old session.
            window.location.assign(result.redirectTo);
            return;
          }
          setState(result);
        });
      }}
    >
      <p>{t("Esto no se puede deshacer.", "This can't be undone.")}</p>
      <ul>
        <li>{t("Se borran tu acceso, tu foto de perfil, tus avisos y tu email.", "Your sign-in, profile photo, notifications and email are deleted.")}</li>
        <li>{t("Sales de todos tus grupos. Los que creaste pasan al miembro más antiguo; si no queda nadie, se borran.", "You leave all your groups. Groups you created pass to the longest-standing member; if nobody's left, they're deleted.")}</li>
        <li>{t("Tus tablas pasan a quien lleve el grupo.", "Your tables pass to whoever runs the group.")}</li>
        <li>{t("En los registros compartidos tu nombre se queda, tachado, para que los puntos de los demás no cambien.", "In shared entries your name stays, struck through, so other people's points don't change.")}</li>
      </ul>
      <label className="field">
        <span>
          {t("Escribe", "Type")} <b>{word}</b> {t("para confirmar", "to confirm")}
        </span>
        <input
          name="confirm"
          value={typed}
          onChange={(event) => setTyped(event.currentTarget.value)}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
        />
      </label>
      {state.message ? <p className="form-message error">{state.message}</p> : null}
      <button className="danger-button delete-account-button" disabled={!ready || pending}>
        {pending ? <LoaderCircle className="spin" size={18} /> : <Trash2 size={18} />}
        {pending ? t("Borrando…", "Deleting…") : t("Borrar mi cuenta", "Delete my account")}
      </button>
    </form>
  );
}
