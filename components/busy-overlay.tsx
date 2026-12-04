"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { useLanguage } from "@/components/language-provider";
import {
  addPending,
  beginNavigation,
  endNavigation,
  isBlocking,
  isNavigating,
  isPageChangingLink,
  subscribeBusy
} from "@/lib/busy";

// Quick actions finish before this and never flash the overlay.
const SHOW_DELAY = 200;

/** Blocks the screen (frosted, with a spinner) while `pending` is true. */
export function useBlockingPending(pending: boolean) {
  useEffect(() => {
    if (!pending) return;
    return addPending();
  }, [pending]);
}

export function BusySpinner({ label }: { label: string }) {
  return (
    <div className="busy-spinner" role="status" aria-live="polite">
      <svg viewBox="0 0 50 50" aria-hidden="true">
        <circle className="busy-track" cx="25" cy="25" r="20" />
        <circle className="busy-arc" cx="25" cy="25" r="20" />
      </svg>
      <span className="visually-hidden">{label}</span>
    </div>
  );
}

/**
 * While a form action runs: a frosted full-screen overlay. It is a modal
 * <dialog>, so it sits in the top layer above open sheets and blocks every
 * click and key until the action ends.
 * While a page changes: only a thin progress bar at the top. The page's
 * loading skeleton covers the wait, and the app stays usable.
 */
export function BusyOverlay() {
  const { t } = useLanguage();
  const busy = useSyncExternalStore(subscribeBusy, isBlocking, () => false);
  const navigating = useSyncExternalStore(subscribeBusy, isNavigating, () => false);
  const [visible, setVisible] = useState(false);
  const [progressVisible, setProgressVisible] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Path + query the app is currently showing (hash changes don't count).
  const shownUrl = useRef("");

  // A navigation is over once the URL has changed.
  useEffect(() => {
    shownUrl.current = window.location.pathname + window.location.search;
    endNavigation();
  }, [pathname, searchParams]);

  // Link clicks that change the page start a navigation.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest("a[href]");
      if (anchor instanceof HTMLAnchorElement && isPageChangingLink(anchor, window.location)) {
        beginNavigation();
      }
    };
    // Back/forward navigates too, unless it only moves between hashes.
    const onPop = () => {
      if (window.location.pathname + window.location.search !== shownUrl.current) {
        beginNavigation();
      }
    };
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPop);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPop);
    };
  }, []);

  useEffect(() => {
    if (!busy) {
      setVisible(false);
      return;
    }
    const timer = window.setTimeout(() => setVisible(true), SHOW_DELAY);
    return () => window.clearTimeout(timer);
  }, [busy]);

  useEffect(() => {
    if (!navigating) {
      setProgressVisible(false);
      return;
    }
    const timer = window.setTimeout(() => setProgressVisible(true), SHOW_DELAY);
    return () => window.clearTimeout(timer);
  }, [navigating]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (visible && !dialog.open) dialog.showModal();
    if (!visible && dialog.open) dialog.close();
  }, [visible]);

  return (
    <>
      {progressVisible && !visible ? (
        <div className="nav-progress" role="progressbar" aria-label={t("Cargando", "Loading")} />
      ) : null}
      <dialog
        ref={ref}
        className="busy-overlay"
        aria-label={t("Cargando", "Loading")}
        onCancel={(event) => event.preventDefault()}
      >
        {visible ? <BusySpinner label={t("Cargando…", "Loading…")} /> : null}
      </dialog>
    </>
  );
}

