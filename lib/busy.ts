/**
 * App-wide "busy" state behind the blocking loading overlay.
 * Something is busy while a form action is pending or a navigation that
 * changes the page is under way.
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
