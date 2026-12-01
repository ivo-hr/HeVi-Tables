"use client";

import { BellRing, ChevronRight, Globe2, LogOut, Palette, Scale, Trash2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import { signOutAction } from "@/app/actions/auth";
import { DeleteAccount } from "@/components/delete-account";
import { useLanguage } from "@/components/language-provider";
import { Sheet } from "@/components/sheet";

type SettingKey = "apariencia" | "idioma" | "avisos" | "legal";
type SheetKey = SettingKey | "borrar";

/** iOS-style grouped rows; each one opens its settings in a sheet. */
export function SettingsList({
  themeLabel,
  sections
}: {
  themeLabel: string;
  sections: Record<SettingKey, ReactNode>;
}) {
  const { locale, t } = useLanguage();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [open, setOpen] = useState<SheetKey | null>(null);

  // The desktop account menu links straight to /perfil?ajuste=apariencia.
  useEffect(() => {
    const requested = searchParams.get("ajuste");
    if (requested && requested in sections) setOpen(requested as SettingKey);
  }, [searchParams]);

  const close = () => {
    setOpen(null);
    if (searchParams.get("ajuste")) router.replace("/perfil", { scroll: false });
  };

  const rows: Array<{ key: SettingKey; icon: typeof Palette; label: string; value?: string; tone: string }> = [
    { key: "apariencia", icon: Palette, label: t("Apariencia", "Appearance"), value: themeLabel, tone: "item-tone-rose" },
    { key: "idioma", icon: Globe2, label: t("Idioma", "Language"), value: locale === "en" ? "English" : "Español", tone: "item-tone-blue" },
    { key: "avisos", icon: BellRing, label: t("Notificaciones", "Notifications"), tone: "item-tone-amber" }
  ];
  const titles: Record<SettingKey, string> = {
    apariencia: t("Apariencia", "Appearance"),
    idioma: t("Idioma", "Language"),
    avisos: t("Notificaciones", "Notifications"),
    legal: t("Privacidad y legal", "Privacy & legal")
  };

  return (
    <>
      <div className="settings-group">
        {rows.map(({ key, icon: Icon, label, value, tone }) => (
          <button key={key} type="button" className="settings-row" onClick={() => setOpen(key)}>
            <span className={`settings-row-icon ${tone}`}><Icon size={17} /></span>
            <span className="settings-row-label">{label}</span>
            {value ? <span className="settings-row-value">{value}</span> : null}
            <ChevronRight size={17} className="settings-row-chevron" />
          </button>
        ))}
      </div>
      <div className="settings-group">
        <button type="button" className="settings-row" onClick={() => setOpen("legal")}>
          <span className="settings-row-icon item-tone-plum"><Scale size={17} /></span>
          <span className="settings-row-label">{t("Privacidad y legal", "Privacy & legal")}</span>
          <ChevronRight size={17} className="settings-row-chevron" />
        </button>
        <form action={signOutAction}>
          <button className="settings-row">
            <span className="settings-row-icon item-tone-blue"><LogOut size={17} /></span>
            <span className="settings-row-label">{t("Cerrar sesión", "Sign out")}</span>
          </button>
        </form>
      </div>
      <div className="settings-group">
        <button type="button" className="settings-row settings-row-danger" onClick={() => setOpen("borrar")}>
          <span className="settings-row-icon"><Trash2 size={17} /></span>
          <span className="settings-row-label">{t("Borrar cuenta", "Delete account")}</span>
        </button>
      </div>
      {(Object.keys(titles) as SettingKey[]).map((key) => (
        <Sheet key={key} open={open === key} onClose={close} title={titles[key]} wide={key === "legal"}>
          {sections[key]}
        </Sheet>
      ))}
      <Sheet open={open === "borrar"} onClose={close} title={t("Borrar cuenta", "Delete account")}>
        <DeleteAccount />
      </Sheet>
    </>
  );
}
