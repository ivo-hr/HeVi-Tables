const PLACEHOLDER_ORIGIN = "https://tablazo.invalid";

/**
 * Returns `value` only when it is a same-origin path such as `/grupos/1`.
 * Browsers and the URL parser treat `\` like `/`, so `/\evil.com` would
 * otherwise become the protocol-relative `//evil.com`.
 */
export function safeNextPath(value: string | null | undefined) {
  if (!value || !value.startsWith("/") || /[\\\u0000-\u001f]/.test(value)) {
    return "/";
  }

  try {
    const resolved = new URL(value, PLACEHOLDER_ORIGIN);
    if (resolved.origin !== PLACEHOLDER_ORIGIN) return "/";
    return `${resolved.pathname}${resolved.search}${resolved.hash}`;
  } catch {
    return "/";
  }
}
