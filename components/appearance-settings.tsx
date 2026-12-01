"use client";

import { useState, useTransition } from "react";
import { LoaderCircle, Monitor, Moon, Palette, Save, Sun } from "lucide-react";

import { updateAppearanceAction } from "@/app/actions/preferences";
import { useLanguage } from "@/components/language-provider";
import { applyAppearance } from "@/components/theme-controller";
import type {
  AccentColor,
  ActionResult,
  ThemePreference
} from "@/lib/types";

const themes: Array<{
  value: ThemePreference;
  label: string;
  icon: typeof Sun;
}> = [
  { value: "light", label: "Claro", icon: Sun },
  { value: "dark", label: "Oscuro", icon: Moon },
  { value: "system", label: "Sistema", icon: Monitor }
];

// Stored keys predate the logo palette; only the colours and names changed.
const accents: Array<{ value: AccentColor; es: string; en: string; color: string }> = [
  { value: "emerald", es: "Mesa", en: "Table", color: "#1f9d55" },
  { value: "orange", es: "Corona", en: "Crown", color: "#e9a319" },
  { value: "rose", es: "Carta", en: "Card", color: "#d93a3a" },
  { value: "violet", es: "Botella", en: "Bottle", color: "#a8641c" },
  { value: "blue", es: "Mando", en: "Controller", color: "#4a5568" }
];

export function AppearanceSettings({
  initialTheme,
  initialAccent
}: {
  initialTheme: ThemePreference;
  initialAccent: AccentColor;
}) {
  const { t } = useLanguage();
  const [theme, setTheme] = useState(initialTheme);
  const [accent, setAccent] = useState(initialAccent);
  const [state, setState] = useState<ActionResult>({ ok: false });
  const [pending, startTransition] = useTransition();

  const preview = (nextTheme: ThemePreference, nextAccent: AccentColor) => {
    setTheme(nextTheme);
    setAccent(nextAccent);
    applyAppearance(nextTheme, nextAccent);
    setState({ ok: false });
  };

  return (
    <section className="appearance-card">
      <div className="appearance-heading">
        <span className="settings-block-icon">
          <Palette size={19} />
        </span>
        <div>
          <span className="eyebrow">{t("Apariencia", "Appearance")}</span>
          <h2>{t("Que no parezca el mismo sitio", "Change the look")}</h2>
          <p>{t("No mejora tus resultados, pero algo es algo.", "It won't improve your results. It's something, though.")}</p>
        </div>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          const formData = new FormData();
          formData.set("theme", theme);
          formData.set("accent", accent);
          startTransition(async () => setState(await updateAppearanceAction(formData)));
        }}
      >
        <fieldset className="appearance-options">
          <legend>{t("Tema", "Theme")}</legend>
          <div className="theme-options">
            {themes.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.value}
                  type="button"
                  className={theme === item.value ? "active" : undefined}
                  onClick={() => preview(item.value, accent)}
                  aria-pressed={theme === item.value}
                >
                  <Icon size={19} />
                  {item.value === "light" ? t("Claro", "Light") : item.value === "dark" ? t("Oscuro", "Dark") : t("Sistema", "System")}
                </button>
              );
            })}
          </div>
        </fieldset>
        <fieldset className="appearance-options">
          <legend>{t("Color principal", "Accent colour")}</legend>
          <div className="accent-options">
            {accents.map((item) => (
              <button
                key={item.value}
                type="button"
                className={accent === item.value ? "active" : undefined}
                onClick={() => preview(theme, item.value)}
                aria-label={t(item.es, item.en)}
                aria-pressed={accent === item.value}
                title={t(item.es, item.en)}
              >
                <span style={{ backgroundColor: item.color }} />
              </button>
            ))}
          </div>
        </fieldset>
        {state.message ? (
          <p className={state.ok ? "form-message success" : "form-message error"}>
            {state.message}
          </p>
        ) : null}
        <button className="primary-button" disabled={pending}>
          {pending ? <LoaderCircle className="spin" size={18} /> : <Save size={18} />}
          {pending ? t("Guardando…", "Saving…") : t("Guardar apariencia", "Save appearance")}
        </button>
      </form>
    </section>
  );
}
