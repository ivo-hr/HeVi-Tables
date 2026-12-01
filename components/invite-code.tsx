"use client";

import { useState, useTransition } from "react";
import { Check, Copy, LoaderCircle, RefreshCw, Share2 } from "lucide-react";
import { useRouter } from "next/navigation";

import { rotateInviteCodeAction } from "@/app/actions/groups";
import { useBlockingPending } from "@/components/busy-overlay";
import { useLanguage } from "@/components/language-provider";

type InviteCodeProps = {
  code: string;
  groupName: string;
  groupId: string;
  canRotate: boolean;
};

export function InviteCode({ code, groupName, groupId, canRotate }: InviteCodeProps) {
  const { t } = useLanguage();
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [message, setMessage] = useState<string>();
  const [pending, startTransition] = useTransition();
  useBlockingPending(pending);

  // Opening /unirse/<code> shows the group and asks before joining; people
  // without an account sign up first and land back on that popup.
  const shareInvite = async () => {
    const url = new URL(`/unirse/${code}`, window.location.origin).toString();
    const text = t(`Únete a «${groupName}» en Tablazo`, `Join “${groupName}” on Tablazo`);
    if (navigator.share) {
      try {
        await navigator.share({ title: "Tablazo", text, url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setMessage(t("Enlace copiado. Pégalo donde quieras.", "Link copied. Paste it anywhere."));
    } catch {
      setMessage(url);
    }
  };

  return (
    <aside className="invite-card">
      <div>
        <h2>{t("Invitar a gente", "Invite people")}</h2>
        <p>{t("Quien abra el enlace verá el grupo y podrá unirse.", "Whoever opens the link sees the group and can join.")}</p>
      </div>
      <button type="button" className="primary-button invite-share-button" onClick={shareInvite}>
        <Share2 size={18} />
        {t("Enviar invitación", "Send invite")}
      </button>
      <span className="invite-code-label">{t("O pasa el código:", "Or share the code:")}</span>
      <div className="invite-code-row">
        <code>{code}</code>
        <button
          type="button"
          className="copy-code-button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(code);
              setCopied(true);
              setMessage(undefined);
              window.setTimeout(() => setCopied(false), 1800);
            } catch {
              setMessage(t("No se ha copiado. Mantén pulsado el código y cópialo a mano.", "Copy failed. Long-press the code and do it by hand."));
            }
          }}
        >
          {copied ? <Check size={17} /> : <Copy size={17} />}
          {copied ? t("Copiado", "Copied") : t("Copiar", "Copy")}
        </button>
      </div>
      {canRotate ? (
        <button
          type="button"
          className="rotate-code-button"
          disabled={pending}
          onClick={() => {
            const formData = new FormData();
            formData.set("group_id", groupId);
            startTransition(async () => {
              const result = await rotateInviteCodeAction(formData);
              setMessage(result.message);
              if (result.ok) router.refresh();
            });
          }}
        >
          {pending ? <LoaderCircle className="spin" size={14} /> : <RefreshCw size={14} />}
          {t("Renovar código", "Rotate code")}
        </button>
      ) : null}
      {message ? <small className="invite-feedback">{message}</small> : null}
    </aside>
  );
}
