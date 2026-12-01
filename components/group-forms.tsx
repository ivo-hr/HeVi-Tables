"use client";

import { useState, useTransition } from "react";
import { ArrowRight, LoaderCircle, Plus } from "lucide-react";
import { useRouter } from "next/navigation";

import {
  createGroupAction,
  joinGroupAction
} from "@/app/actions/groups";
import { useBlockingPending } from "@/components/busy-overlay";
import { useLanguage } from "@/components/language-provider";
import { truncateGroupMark } from "@/lib/group-mark";
import type { ActionResult } from "@/lib/types";

type GroupFormProps = {
  mode: "create" | "join";
};

export function GroupForm({ mode }: GroupFormProps) {
  const { t } = useLanguage();
  const router = useRouter();
  const [state, setState] = useState<ActionResult>({ ok: false });
  const [pending, startTransition] = useTransition();
  useBlockingPending(pending);
  const creating = mode === "create";
  const [mark, setMark] = useState("");
  const [customMark, setCustomMark] = useState(false);

  const suggestedMark = (name: string) =>
    truncateGroupMark(name.replace(/[^\p{L}\p{N}]/gu, ""));

  return (
    <form
      id={creating ? "nuevo-grupo" : "unirse-grupo"}
      className="sheet-form"
      onSubmit={(event) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        startTransition(async () => {
          const result = creating
            ? await createGroupAction(formData)
            : await joinGroupAction(formData);
          if (result.redirectTo) {
            router.push(result.redirectTo);
            return;
          }
          setState(result);
        });
      }}
    >
      {creating ? (
        <div className="group-create-fields">
          <label className="field group-action-field">
            <span>{t("Nombre del grupo", "Group name")}</span>
            <input
              name="name"
              maxLength={80}
              placeholder={t("Los del viaje", "The trip crew")}
              autoComplete="off"
              onChange={(event) => {
                if (!customMark) setMark(suggestedMark(event.currentTarget.value));
              }}
              required
            />
          </label>
          <label className="field group-mark-field">
            <span>{t("Hasta 3 símbolos", "Up to 3 symbols")}</span>
            <input
              name="mark"
              value={mark}
              placeholder="LV🔥"
              autoComplete="off"
              spellCheck={false}
              onChange={(event) => {
                setCustomMark(true);
                setMark(truncateGroupMark(event.currentTarget.value));
              }}
              aria-label={t("Hasta tres símbolos del grupo", "Up to three group symbols")}
              required
            />
          </label>
        </div>
      ) : (
        <label className="field group-action-field">
          <span>{t("Código de invitación", "Invite code")}</span>
          <input
            name="code"
            maxLength={14}
            placeholder="A1B2C3D4E5"
            autoComplete="off"
            spellCheck={false}
            required
          />
        </label>
      )}
      {state.message ? <p className="form-message error">{state.message}</p> : null}
      <button className="primary-button" disabled={pending}>
        {pending ? <LoaderCircle className="spin" size={18} /> : creating ? <Plus size={18} /> : null}
        {pending ? t("Un momento…", "One moment…") : creating ? t("Crear grupo", "Create group") : t("Entrar al grupo", "Join group")}
        {!pending && !creating ? <ArrowRight size={18} /> : null}
      </button>
    </form>
  );
}
