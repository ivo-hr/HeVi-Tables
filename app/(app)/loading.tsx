"use client";

import { BusySpinner } from "@/components/busy-overlay";
import { useLanguage } from "@/components/language-provider";

/** Shown while a page streams in: the same frosted overlay as any wait. */
export default function Loading() {
  const { t } = useLanguage();
  return (
    <div className="busy-overlay busy-overlay-static">
      <BusySpinner label={t("Cargando…", "Loading…")} />
    </div>
  );
}
