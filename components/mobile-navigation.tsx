"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, Info, Layers3, Trophy, UserRound, UsersRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { useLanguage } from "@/components/language-provider";
import { groupTabFromHash, selectGroupTab, type GroupTab } from "@/lib/group-tabs";

/**
 * Context-aware bottom bar. Outside a group: Groups · Open tables · Profile.
 * Inside a group: back · Tables · Leaderboard · Group, as real tabs.
 */
export function MobileNavigation() {
  const { t } = useLanguage();
  const pathname = usePathname();
  const [tab, setTab] = useState<GroupTab>("tablas");
  const groupMatch = pathname.match(/^\/grupos\/([0-9a-f-]+)/i);
  const groupPath = groupMatch ? `/grupos/${groupMatch[1]}` : null;
  const onGroupLanding = Boolean(groupPath) && pathname === groupPath;

  useEffect(() => {
    const update = () => setTab(groupTabFromHash(window.location.hash));
    update();
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, [pathname]);

  if (groupPath) {
    const tabs: Array<{ id: GroupTab; label: string; icon: typeof Layers3 }> = [
      { id: "tablas", label: t("Tablas", "Tables"), icon: Layers3 },
      { id: "ranking", label: t("Ranking", "Leaderboard"), icon: Trophy },
      { id: "info", label: t("Grupo", "Group"), icon: Info }
    ];
    // On a table page, "back" returns to the group; on the group, to home.
    const backHref = onGroupLanding ? "/" : `${groupPath}#tablas`;
    return (
      <nav className="mobile-nav mobile-nav-group" aria-label={t("Navegación del grupo", "Group navigation")}>
        <Link href={backHref} className="mobile-nav-back" aria-label={onGroupLanding ? t("Mis grupos", "My groups") : t("Volver al grupo", "Back to group")}>
          <ChevronLeft size={22} />
        </Link>
        {tabs.map(({ id, label, icon: Icon }) => {
          const active = onGroupLanding && tab === id;
          return onGroupLanding ? (
            <button
              key={id}
              type="button"
              className={active ? "active" : undefined}
              aria-current={active ? "page" : undefined}
              onClick={() => selectGroupTab(id)}
            >
              <Icon size={20} />
              <span>{label}</span>
            </button>
          ) : (
            <Link key={id} href={`${groupPath}#${id}`} className={id === "tablas" ? "active" : undefined}>
              <Icon size={20} />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <nav className="mobile-nav" aria-label={t("Navegación", "Navigation")}>
      <Link href="/" className={pathname === "/" ? "active" : undefined} aria-current={pathname === "/" ? "page" : undefined}>
        <UsersRound size={20} />
        <span>{t("Grupos", "Groups")}</span>
      </Link>
      <Link
        href="/abiertas"
        className={pathname === "/abiertas" ? "active" : undefined}
        aria-current={pathname === "/abiertas" ? "page" : undefined}
      >
        <Layers3 size={20} />
        <span>{t("Abiertas", "Open")}</span>
      </Link>
      <Link href="/perfil" className={pathname.startsWith("/perfil") ? "active" : undefined} aria-current={pathname.startsWith("/perfil") ? "page" : undefined}>
        <UserRound size={20} />
        <span>{t("Perfil", "Profile")}</span>
      </Link>
    </nav>
  );
}
