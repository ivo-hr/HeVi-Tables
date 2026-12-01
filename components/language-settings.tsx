"use client";

import { Check, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { updateLanguageAction } from "@/app/actions/preferences";
import { useBlockingPending } from "@/components/busy-overlay";
import { useLanguage } from "@/components/language-provider";
import type { ActionResult } from "@/lib/types";
import type { AppLocale } from "@/lib/i18n";

const languages: Array<{ value: AppLocale; nativeLabel: string; detail: string }> = [
  { value: "es", nativeLabel: "Español", detail: "Interfaz en español" },
  { value: "en", nativeLabel: "English", detail: "Interface in English" }
];

export function LanguageSettings() {
  const { locale, t } = useLanguage();
  const router = useRouter();
  const [selected, setSelected] = useState(locale);
  const [state, setState] = useState<ActionResult>({ ok: false });
  const [pending, startTransition] = useTransition();
  useBlockingPending(pending);

  const save = (nextLocale: AppLocale) => {
    setSelected(nextLocale);
    setState({ ok: false });
    const formData = new FormData();
    formData.set("locale", nextLocale);
    startTransition(async () => {
      const result = await updateLanguageAction(formData);
      setState(result);
      if (result.ok) router.refresh();
    });
  };

  return (
    <section className="appearance-card language-card">
      <div className="language-options" role="radiogroup" aria-label={t("Idioma de la aplicación", "App language")}>
        {languages.map((language) => (
          <button
            key={language.value}
            type="button"
            role="radio"
            aria-checked={selected === language.value}
            className={selected === language.value ? "active" : undefined}
            disabled={pending}
            onClick={() => save(language.value)}
          >
            <span>
              <strong>{language.nativeLabel}</strong>
              <small>{language.detail}</small>
            </span>
            {pending && selected === language.value ? (
              <LoaderCircle className="spin" size={18} />
            ) : selected === language.value ? (
              <Check size={18} />
            ) : null}
          </button>
        ))}
      </div>
      {state.message ? (
        <p className={state.ok ? "form-message success" : "form-message error"}>
          {state.message}
        </p>
      ) : null}
    </section>
  );
}
