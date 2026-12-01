"use client";

import { Crown, Layers3, LoaderCircle, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { joinGroupAction } from "@/app/actions/groups";
import { Avatar } from "@/components/avatar";
import { useBlockingPending } from "@/components/busy-overlay";
import { useLanguage } from "@/components/language-provider";
import { Sheet } from "@/components/sheet";
import { groupMarkLength } from "@/lib/group-mark";
import { stableToneClass } from "@/lib/presentation";
import type { ActionResult, InvitePreview } from "@/lib/types";

/** The "do you want to join?" popup an invite link opens. */
export function JoinInvite({ code, preview }: { code: string; preview: InvitePreview }) {
  const { t } = useLanguage();
  const router = useRouter();
  const [open, setOpen] = useState(true);
  const [state, setState] = useState<ActionResult>({ ok: false });
  const [pending, startTransition] = useTransition();
  useBlockingPending(pending);
  const extra = preview.member_count - preview.members.length;

  const decline = () => {
    setOpen(false);
    router.push("/");
  };

  return (
    <Sheet open={open} onClose={decline} title={t("Te han invitado", "You're invited")}>
      <div className="invite-preview">
        <div
          className={`group-large-mark ${stableToneClass(`group:${preview.group_id}`)}`}
          data-mark-length={groupMarkLength(preview.mark)}
          aria-hidden="true"
        >
          {preview.mark}
        </div>
        <h3>{preview.name}</h3>
        <p className="invite-preview-stats">
          <span>
            <Users size={15} />
            {preview.member_count} {preview.member_count === 1 ? t("miembro", "member") : t("miembros", "members")}
          </span>
          <span>
            <Layers3 size={15} />
            {preview.table_count} {preview.table_count === 1 ? t("tabla", "table") : t("tablas", "tables")}
            {preview.open_table_count ? ` · ${preview.open_table_count} ${t("abiertas", "open")}` : ""}
          </span>
        </p>
        <ul className="invite-preview-members">
          {preview.members.map((member, index) => (
            <li key={`${member.username}-${index}`}>
              <Avatar name={member.username} src={member.avatar_url} size="sm" />
              <span>{member.username}</span>
              {member.owner ? <Crown size={14} aria-label={t("Creador", "Creator")} /> : null}
            </li>
          ))}
          {extra > 0 ? (
            <li className="invite-preview-more">
              {t(`y ${extra} más`, `and ${extra} more`)}
            </li>
          ) : null}
        </ul>
      </div>
      {state.message ? <p className="form-message error">{state.message}</p> : null}
      <div className="invite-preview-actions">
        <button type="button" className="ghost-button" onClick={decline} disabled={pending}>
          {t("Ahora no", "Not now")}
        </button>
        <button
          type="button"
          className="primary-button"
          disabled={pending}
          onClick={() => {
            const formData = new FormData();
            formData.set("code", code);
            startTransition(async () => {
              const result = await joinGroupAction(formData);
              if (result.redirectTo) {
                router.push(result.redirectTo);
                return;
              }
              setState(result);
            });
          }}
        >
          {pending ? <LoaderCircle className="spin" size={18} /> : <Users size={18} />}
          {t("Unirme", "Join")}
        </button>
      </div>
    </Sheet>
  );
}
