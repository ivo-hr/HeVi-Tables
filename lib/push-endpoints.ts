// Hosts of the browser push services. Subscriptions may only point at these,
// so the send-push Edge Function can never be used to reach other servers.
// Keep in sync with supabase/functions/send-push/index.ts.
export const PUSH_SERVICE_HOST_SUFFIXES = [
  "fcm.googleapis.com",
  "push.services.mozilla.com",
  "notify.windows.com",
  "push.apple.com"
] as const;

export function isAllowedPushEndpoint(endpoint: string) {
  try {
    const url = new URL(endpoint);
    if (url.protocol !== "https:" || url.username || url.password || url.port) {
      return false;
    }
    const host = url.hostname.toLowerCase();
    return PUSH_SERVICE_HOST_SUFFIXES.some(
      (suffix) => host === suffix || host.endsWith(`.${suffix}`)
    );
  } catch {
    return false;
  }
}
