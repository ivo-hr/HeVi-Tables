"use client";

import { ChevronDown, Globe, LogOut, Palette, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { signOutAction } from "@/app/actions/auth";
import { syncLanguagePreferenceAction } from "@/app/actions/preferences";
import { Avatar } from "@/components/avatar";
import { MobileNavigation } from "@/components/mobile-navigation";
import { NotificationMenu, NotificationsProvider } from "@/components/notification-menu";
import { useLanguage } from "@/components/language-provider";
import { ThemeController } from "@/components/theme-controller";
import type { Notification, Profile } from "@/lib/types";

type AppShellProps = {
  profile: Profile;
  userId: string;
  notifications: Notification[];
  children: React.ReactNode;
};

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

export function AppShell({ profile, userId, notifications, children }: AppShellProps) {
  const { locale, t } = useLanguage();
  const router = useRouter();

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
          <nav className="desktop-nav" aria-label={t("Navegación principal", "Main navigation")}>
            <NotificationMenu />
            <AccountMenu profile={profile} />
          </nav>
        </header>
        <main className="page-shell">{children}</main>
        <MobileNavigation />
      </div>
    </NotificationsProvider>
  );
}
