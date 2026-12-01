"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

import { beginNavigation } from "@/lib/busy";
import { GROUP_TABS, groupTabFromHash, selectGroupTab } from "@/lib/group-tabs";

/** Screens of the home bottom bar, in the order they appear. */
const HOME_SCREENS = ["/", "/abiertas", "/perfil"];

const MIN_DISTANCE = 70;
const MAX_DURATION = 700;
const EDGE_GUARD = 24;

// Gestures that start on these belong to the element, not to navigation.
const IGNORE = [
  "input",
  "textarea",
  "select",
  "canvas",
  "[contenteditable]",
  "dialog",
  "[data-no-swipe]",
  ".image-editor-stage",
  ".notification-panel",
  ".account-panel",
  ".custom-select-popover"
].join(",");

function scrollsHorizontally(start: Element | null) {
  for (let node = start; node && node !== document.body; node = node.parentElement) {
    const style = getComputedStyle(node);
    if (/(auto|scroll)/.test(style.overflowX) && node.scrollWidth > node.clientWidth + 1) {
      return true;
    }
  }
  return false;
}

/**
 * Horizontal swipes on phones move between the bottom-bar screens:
 * Groups ↔ Open tables ↔ Profile, or Tables ↔ Leaderboard ↔ Info in a group.
 */
export function SwipeNavigation() {
  const router = useRouter();
  const pathname = usePathname();
  const pending = useRef<"next" | "prev" | null>(null);

  useEffect(() => {
    HOME_SCREENS.forEach((href) => router.prefetch(href));
  }, [router]);

  // Slide the new screen in from the side the finger came from.
  useEffect(() => {
    const play = () => {
      const direction = pending.current;
      if (!direction) return;
      pending.current = null;
      const root = document.documentElement;
      root.dataset.swipe = direction;
      window.setTimeout(() => {
        if (root.dataset.swipe === direction) delete root.dataset.swipe;
      }, 320);
    };
    play();
    window.addEventListener("hashchange", play);
    return () => window.removeEventListener("hashchange", play);
  }, [pathname]);

  useEffect(() => {
    if (!window.matchMedia("(max-width: 700px)").matches) return;
    let start: { x: number; y: number; time: number } | null = null;

    const onStart = (event: TouchEvent) => {
      start = null;
      if (event.touches.length !== 1) return;
      const touch = event.touches[0];
      const target = event.target as Element | null;
      if (touch.clientX < EDGE_GUARD || touch.clientX > window.innerWidth - EDGE_GUARD) return;
      if (document.querySelector("dialog[open]")) return;
      if (target?.closest(IGNORE) || scrollsHorizontally(target)) return;
      start = { x: touch.clientX, y: touch.clientY, time: Date.now() };
    };

    const onEnd = (event: TouchEvent) => {
      if (!start) return;
      const touch = event.changedTouches[0];
      const dx = touch.clientX - start.x;
      const dy = touch.clientY - start.y;
      const quick = Date.now() - start.time < MAX_DURATION;
      start = null;
      if (!quick || Math.abs(dx) < MIN_DISTANCE || Math.abs(dx) < Math.abs(dy) * 2) return;
      const step = dx < 0 ? 1 : -1; // swipe left → next screen

      const path = window.location.pathname;
      const group = path.match(/^\/grupos\/[0-9a-f-]+$/i);
      if (group) {
        const current = GROUP_TABS.indexOf(groupTabFromHash(window.location.hash));
        const next = GROUP_TABS[current + step];
        if (!next) return;
        pending.current = step > 0 ? "next" : "prev";
        selectGroupTab(next);
        return;
      }

      const index = HOME_SCREENS.indexOf(path);
      if (index === -1) return;
      const next = HOME_SCREENS[index + step];
      if (!next) return;
      pending.current = step > 0 ? "next" : "prev";
      beginNavigation();
      router.push(next);
    };

    document.addEventListener("touchstart", onStart, { passive: true });
    document.addEventListener("touchend", onEnd, { passive: true });
    return () => {
      document.removeEventListener("touchstart", onStart);
      document.removeEventListener("touchend", onEnd);
    };
  }, [router]);

  return null;
}
