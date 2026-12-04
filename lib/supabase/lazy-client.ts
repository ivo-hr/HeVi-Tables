"use client";

import type { createClient } from "@/lib/supabase/client";

/**
 * The Supabase browser client is the largest piece of client JavaScript, and
 * pages only need it for live updates and a few clicks. Loading it on demand
 * keeps it out of every page's startup bundle.
 */
export type BrowserClient = ReturnType<typeof createClient>;

let pending: Promise<BrowserClient> | undefined;

export function loadBrowserClient(): Promise<BrowserClient> {
  pending ??= import("@/lib/supabase/client").then((mod) => mod.createClient());
  return pending;
}

/**
 * Runs `callback` once the browser is idle after the page has loaded, so
 * live subscriptions don't compete with the first paint. Returns a cancel
 * function. Safari has no requestIdleCallback, so it falls back to a timer.
 */
export function whenIdle(callback: () => void, timeout = 2000): () => void {
  if (typeof window.requestIdleCallback === "function") {
    const handle = window.requestIdleCallback(callback, { timeout });
    return () => window.cancelIdleCallback(handle);
  }
  const handle = window.setTimeout(callback, 300);
  return () => window.clearTimeout(handle);
}
