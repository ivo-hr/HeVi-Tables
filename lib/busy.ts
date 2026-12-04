/**
 * App-wide "busy" state. A pending form action blocks the screen with the
 * loading overlay; a navigation that changes the page only shows a progress
 * bar while the page's skeleton streams in.
 */
type Listener = () => void;

const listeners = new Set<Listener>();
let pendingCount = 0;
let navigating = false;
let navigationTimer: ReturnType<typeof setTimeout> | undefined;

// A navigation that never lands (offline, cancelled) must not lock the app.
const NAVIGATION_TIMEOUT = 15_000;

function emit() {
  listeners.forEach((listener) => listener());
}

export function subscribeBusy(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function isBusy() {
  return pendingCount > 0 || navigating;
}

/** A form action is running: input is blocked until it finishes. */
export function isBlocking() {
  return pendingCount > 0;
}

/** A page change is under way: shown as a progress bar, input stays free. */
export function isNavigating() {
  return navigating;
}

export function beginNavigation() {
  navigating = true;
  clearTimeout(navigationTimer);
  navigationTimer = setTimeout(endNavigation, NAVIGATION_TIMEOUT);
  emit();
}

export function endNavigation() {
  clearTimeout(navigationTimer);
  if (!navigating) return;
  navigating = false;
  emit();
}

/** Marks one blocking task as running; call the returned function when done. */
export function addPending() {
  pendingCount += 1;
  emit();
  let done = false;
  return () => {
    if (done) return;
    done = true;
    pendingCount = Math.max(0, pendingCount - 1);
    emit();
  };
}

/** Whether clicking this link starts a navigation to a different page. */
export function isPageChangingLink(anchor: HTMLAnchorElement, current: Location) {
  if (anchor.target && anchor.target !== "_self") return false;
  if (anchor.hasAttribute("download")) return false;
  const href = anchor.getAttribute("href");
  if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return false;
  const url = new URL(anchor.href, current.href);
  if (url.origin !== current.origin) return false;
  // Same page, maybe a different hash: instant, nothing to wait for.
  return url.pathname !== current.pathname || url.search !== current.search;
}
