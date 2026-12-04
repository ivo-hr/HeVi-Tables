"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type ReactNode
} from "react";
import { Bell, CircleUserRound, FilePlus2, Flag, ListPlus } from "lucide-react";
import Link from "next/link";

import { markNotificationsReadAction } from "@/app/actions/notifications";
import { useLanguage } from "@/components/language-provider";
import {
  notificationHref,
  showDeviceNotification
} from "@/lib/device-notifications";
import {
  EMPTY_NOTIFICATION_COPY,
  EMPTY_NOTIFICATION_COPY_EN,
  stableVariant
} from "@/lib/presentation";
import { loadBrowserClient, whenIdle } from "@/lib/supabase/lazy-client";
import type { Notification, NotificationKind } from "@/lib/types";

const icons: Record<NotificationKind, typeof Bell> = {
  group_member_joined: CircleUserRound,
  table_created: FilePlus2,
  table_row_created: ListPlus,
  table_closed: Flag
};

type NotificationsValue = {
  userId: string;
  notifications: Notification[];
  unread: number;
  markRead: () => void;
};

const NotificationsContext = createContext<NotificationsValue | null>(null);

export function useNotifications() {
  const value = useContext(NotificationsContext);
  if (!value) throw new Error("useNotifications needs NotificationsProvider.");
  return value;
}

/** One realtime subscription for the bell, on every screen size. */
export function NotificationsProvider({
  userId,
  initialNotifications,
  children
}: {
  userId: string;
  initialNotifications: Notification[];
  children: ReactNode;
}) {
  const [notifications, setNotifications] = useState(initialNotifications);
  const [, startTransition] = useTransition();
  const unread = useMemo(
    () => notifications.filter((notification) => !notification.read_at).length,
    [notifications]
  );

  useEffect(() => {
    setNotifications(initialNotifications);
  }, [initialNotifications]);

  useEffect(() => {
    let cancelled = false;
    let stop: (() => void) | undefined;
    // Subscribe once the page is idle, so the Supabase client loads after
    // the first paint instead of with it.
    const cancelIdle = whenIdle(() => {
      void loadBrowserClient().then((supabase) => {
        if (cancelled) return;
        const channel = supabase
          .channel(`notifications:${userId}`)
          .on(
            "postgres_changes",
            {
              event: "INSERT",
              schema: "public",
              table: "notificaciones",
              filter: `user_id=eq.${userId}`
            },
            (payload) => {
              const notification = payload.new as Notification;
              void showDeviceNotification(notification);
              setNotifications((current) =>
                [notification, ...current.filter((item) => item.id !== notification.id)].slice(0, 30)
              );
            }
          )
          .subscribe();
        stop = () => void supabase.removeChannel(channel);
      });
    });

    return () => {
      cancelled = true;
      cancelIdle();
      stop?.();
    };
  }, [userId]);

  const markRead = useCallback(() => {
    if (!notifications.some((notification) => !notification.read_at)) return;
    const readAt = new Date().toISOString();
    setNotifications((current) =>
      current.map((notification) =>
        notification.read_at ? notification : { ...notification, read_at: readAt }
      )
    );
    startTransition(async () => {
      await markNotificationsReadAction();
    });
  }, [notifications]);

  const value = useMemo(
    () => ({ userId, notifications, unread, markRead }),
    [userId, notifications, unread, markRead]
  );

  return (
    <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>
  );
}

function NotificationList({ onNavigate }: { onNavigate: () => void }) {
  const { locale, date } = useLanguage();
  const { notifications, userId } = useNotifications();
  const emptyCopies: readonly { title: string; body: string }[] =
    locale === "en" ? EMPTY_NOTIFICATION_COPY_EN : EMPTY_NOTIFICATION_COPY;
  const emptyCopy = stableVariant(`empty-notifications:${userId}`, emptyCopies);

  if (!notifications.length) {
    return (
      <div className="notification-empty">
        <Bell size={25} />
        <strong>{emptyCopy.title}</strong>
        <p>{emptyCopy.body}</p>
      </div>
    );
  }

  return (
    <div className="notification-list">
      {notifications.map((notification) => {
        const Icon = icons[notification.kind];
        return (
          <Link
            href={notificationHref(notification)}
            className={notification.read_at ? "notification-item" : "notification-item unread"}
            key={notification.id}
            onClick={onNavigate}
          >
            <span className="notification-icon">
              <Icon size={17} />
            </span>
            <span>
              <strong>{notification.title}</strong>
              <p>{notification.body}</p>
              <small>
                {date(notification.created_at, {
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit"
                })}
              </small>
            </span>
          </Link>
        );
      })}
    </div>
  );
}

/** Bell with a dropdown panel (docked under the top bar on phones). */
export function NotificationMenu() {
  const { t } = useLanguage();
  const { unread, markRead } = useNotifications();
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
    <div className="notification-menu" ref={rootRef}>
      <button
        type="button"
        className="notification-trigger"
        aria-label={unread ? `${unread} ${t("avisos sin leer", "unread notifications")}` : t("Avisos", "Notifications")}
        aria-expanded={open}
        onClick={() => {
          setOpen((current) => !current);
          if (!open) markRead();
        }}
      >
        <Bell size={19} />
        {unread ? <span>{unread > 9 ? "9+" : unread}</span> : null}
      </button>
      {open ? (
        <div className="notification-panel">
          <header>
            <h2>{t("Avisos", "Notifications")}</h2>
          </header>
          <NotificationList onNavigate={() => setOpen(false)} />
        </div>
      ) : null}
    </div>
  );
}
