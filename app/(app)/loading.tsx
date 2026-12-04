"use client";

import { useLanguage } from "@/components/language-provider";

/**
 * Shown while a page streams in: the outline of a page (title, a tab row and
 * a few cards) instead of a full-screen overlay, so the app never looks
 * frozen and the top bar and bottom nav stay usable.
 */
export default function Loading() {
  const { t } = useLanguage();
  return (
    <div className="page-skeleton" role="status" aria-live="polite">
      <span className="visually-hidden">{t("Cargando…", "Loading…")}</span>
      <div className="skeleton-line skeleton-title" />
      <div className="skeleton-line skeleton-tabs" />
      <div className="skeleton-cards">
        <div className="skeleton-card" />
        <div className="skeleton-card" />
        <div className="skeleton-card" />
        <div className="skeleton-card" />
      </div>
    </div>
  );
}
