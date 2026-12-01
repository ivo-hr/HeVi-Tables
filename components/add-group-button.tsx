"use client";

import { KeyRound, Plus, UsersRound } from "lucide-react";
import { useState } from "react";

import { GroupForm } from "@/components/group-forms";
import { useLanguage } from "@/components/language-provider";
import { Sheet } from "@/components/sheet";

export function AddGroupButton() {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"create" | "join">("create");

  return (
    <>
      <button
        type="button"
        className="primary-button add-group-button"
        onClick={() => setOpen(true)}
        aria-label={t("Crear o unirse a un grupo", "Create or join a group")}
      >
        <Plus size={20} />
        <span>{t("Grupo", "Group")}</span>
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={t("Nuevo grupo", "New group")}>
        <div className="segmented" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "create"}
            className={mode === "create" ? "active" : undefined}
            onClick={() => setMode("create")}
          >
            <UsersRound size={16} />
            {t("Crear", "Create")}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "join"}
            className={mode === "join" ? "active" : undefined}
            onClick={() => setMode("join")}
          >
            <KeyRound size={16} />
            {t("Tengo un código", "I have a code")}
          </button>
        </div>
        <GroupForm key={mode} mode={mode} />
      </Sheet>
    </>
  );
}
