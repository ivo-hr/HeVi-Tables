"use client";

import { Info, Layers3, Trophy } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { useLanguage } from "@/components/language-provider";
import { groupTabFromHash, selectGroupTab, type GroupTab } from "@/lib/group-tabs";

/**
 * Tables / Leaderboard / Info. All panels stay mounted (the leaderboard keeps
 * its live subscription); only the active one is shown. The tab lives in the
 * URL hash so it survives reloads and the mobile nav can drive it.
 */
export function GroupTabs({ panels }: { panels: Record<GroupTab, ReactNode> }) {
  const { t } = useLanguage();
  const [tab, setTab] = useState<GroupTab>("tablas");

  useEffect(() => {
    const update = () => setTab(groupTabFromHash(window.location.hash));
    update();
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);

  const tabs: Array<{ id: GroupTab; label: string; icon: typeof Layers3 }> = [
    { id: "tablas", label: t("Tablas", "Tables"), icon: Layers3 },
    { id: "ranking", label: t("Ranking", "Leaderboard"), icon: Trophy },
    { id: "info", label: t("Info", "Info"), icon: Info }
  ];

  return (
    <>
      <div className="segmented group-tabs" role="tablist" aria-label={t("Secciones del grupo", "Group sections")}>
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`tab-${id}`}
            aria-selected={tab === id}
            aria-controls={`panel-${id}`}
            className={tab === id ? "active" : undefined}
            onClick={() => selectGroupTab(id)}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </div>
      {tabs.map(({ id }) => (
        <div
          key={id}
          id={`panel-${id}`}
          role="tabpanel"
          aria-labelledby={`tab-${id}`}
          className="group-tab-panel"
          hidden={tab !== id}
        >
          {panels[id]}
        </div>
      ))}
    </>
  );
}
