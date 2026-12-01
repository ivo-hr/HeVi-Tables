"use client";

import { ChevronDown, ChevronRight, Globe, Layers3, LockKeyhole, LogOut, Palette, UserRound, UsersRound } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { signOutAction } from "@/app/actions/auth";
import { syncLanguagePreferenceAction } from "@/app/actions/preferences";
import { Avatar } from "@/components/avatar";
import { MobileNavigation } from "@/components/mobile-navigation";
import { SwipeNavigation } from "@/components/swipe-navigation";
import { NotificationMenu, NotificationsProvider } from "@/components/notification-menu";
import { useLanguage } from "@/components/language-provider";
import { ThemeController } from "@/components/theme-controller";
import { stableToneClass } from "@/lib/presentation";
import type { NavGroup } from "@/lib/nav-groups";
import type { Notification, Profile } from "@/lib/types";

type AppShellProps = {
  profile: Profile;
  userId: string;
  notifications: Notification[];
  navGroups: NavGroup[];
  children: React.ReactNode;
};

/**
 * Desktop "Grupos" pill. Hover (or keyboard focus) shows the 7 most recently
 * active groups; hovering a group shows its 7 newest tables. Clicking the
 * pill opens all groups, clicking a group opens its tables.
 */
function GroupsMenu({ groups }: { groups: NavGroup[] }) {
  const { t } = useLanguage();
  const pathname = usePathname();
  const active = pathname === "/" || pathname.startsWith("/grupos");
  // After a click the menu stays shut until the pointer leaves it, so it
  // doesn't hang open over the page that just loaded.
  const [suppressed, setSuppressed] = useState(false);
  const close = () => setSuppressed(true);

  return (
    <div
      className={suppressed ? "groups-menu suppressed" : "groups-menu"}
      onMouseLeave={() => setSuppressed(false)}
    >
      <Link href="/" className={active ? "nav-link groups-trigger active" : "nav-link groups-trigger"} onClick={close} aria-haspopup="menu">
        <UsersRound size={17} />
        {t("Grupos", "Groups")}
        <ChevronDown size={15} className="groups-chevron" />
      </Link>
      <div className="groups-panel" role="menu">
        {groups.map((group) => (
          <div className="groups-item" key={group.id}>
            <Link href={`/grupos/${group.id}#tablas`} role="menuitem" onClick={close}>
              <span className={`groups-mark ${stableToneClass(`group:${group.id}`)}`} aria-hidden="true">
                {group.mark}
              </span>
              <span className="groups-name">{group.name}</span>
              <ChevronRight size={15} className="groups-arrow" />
            </Link>
            <div className="tables-flyout" role="menu">
              {group.tables.length ? (
                group.tables.map((table) => (
                  <Link
                    key={table.id}
                    href={`/grupos/${group.id}/tablas/${table.id}`}
                    role="menuitem"
                    onClick={close}
                  >
                    <span className="groups-name">{table.name}</span>
                    {table.closed ? <LockKeyhole size={13} aria-label={t("Cerrada", "Closed")} /> : null}
                  </Link>
                ))
              ) : (
                <span className="menu-empty">{t("Sin tablas todavía", "No tables yet")}</span>
              )}
              <Link href={`/grupos/${group.id}#tablas`} role="menuitem" className="menu-all" onClick={close}>
                {t("Todas las tablas", "All tables")}
              </Link>
            </div>
          </div>
        ))}
        {groups.length ? null : <span className="menu-empty">{t("Sin grupos todavía", "No groups yet")}</span>}
        <Link href="/" role="menuitem" className="menu-all" onClick={close}>
          {t("Todos los grupos", "All groups")}
        </Link>
      </div>
    </div>
  );
}

function AccountMenu({ profile }: { profile: Profile }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div className="account-menu" ref={rootRef}>
      <button
        type="button"
        className="account-trigger"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((current) => !current)}
      >
        <Avatar name={profile.username} src={profile.avatar_url} size="sm" />
        <span className="nav-username">{profile.username}</span>
        <ChevronDown size={16} />
      </button>
      {open ? (
        <div className="account-panel" role="menu">
          <Link href="/perfil" role="menuitem" onClick={() => setOpen(false)}>
            <UserRound size={17} />
            {t("Perfil", "Profile")}
          </Link>
          <Link href="/perfil?ajuste=apariencia" role="menuitem" onClick={() => setOpen(false)}>
            <Palette size={17} />
            {t("Apariencia", "Appearance")}
          </Link>
          <Link href="/perfil?ajuste=idioma" role="menuitem" onClick={() => setOpen(false)}>
            <Globe size={17} />
            {t("Idioma", "Language")}
          </Link>
          <form action={signOutAction}>
            <button role="menuitem" className="account-signout">
              <LogOut size={17} />
              {t("Cerrar sesión", "Sign out")}
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}

export function AppShell({ profile, userId, notifications, navGroups, children }: AppShellProps) {
  const { locale, t } = useLanguage();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (profile.locale === locale) return;
    void syncLanguagePreferenceAction().then(() => router.refresh());
  }, [locale, profile.locale, router]);

  return (
    <NotificationsProvider userId={userId} initialNotifications={notifications}>
      <div className="app-frame">
        <ThemeController theme={profile.theme_preference} accent={profile.accent_color} />
        <header className="topbar">
          <Link href="/" className="brand" aria-label={t("Tablazo, inicio", "Tablazo, home")}>
            <span className="brand-mark" aria-hidden="true">
              <img src="/brand/logo-256.webp" alt="" width={256} height={256} fetchPriority="high" />
            </span>
            <strong>Tablazo</strong>
          </Link>
          <div className="topbar-tools">
            <nav className="desktop-nav" aria-label={t("Navegación principal", "Main navigation")}>
              <GroupsMenu groups={navGroups} />
              <Link href="/abiertas" className={pathname === "/abiertas" ? "nav-link active" : "nav-link"}>
                <Layers3 size={17} />
                {t("Abiertas", "Open tables")}
              </Link>
            </nav>
            <NotificationMenu />
            <div className="desktop-nav">
              <AccountMenu profile={profile} />
            </div>
          </div>
        </header>
        <main className="page-shell">{children}</main>
        <MobileNavigation />
        <SwipeNavigation />
      </div>
    </NotificationsProvider>
  );
}
