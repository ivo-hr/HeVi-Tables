/**
 * Public Supabase Storage images (avatars and table covers) are stored at
 * 512×512 but mostly shown as 34–60 px thumbnails. Routing them through
 * next/image (Netlify Image CDN in production) serves a right-sized WebP
 * instead of the full file. next.config.ts allows exactly this prefix.
 */
export const PUBLIC_STORAGE_PATH = "/storage/v1/object/public/";

function publicStoragePrefix() {
  try {
    const origin = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").origin;
    return `${origin}${PUBLIC_STORAGE_PATH}`;
  } catch {
    return null;
  }
}

/** Whether next/image may resize this URL; anything else stays unoptimized. */
export function isResizableStorageImage(src: string) {
  const prefix = publicStoragePrefix();
  return Boolean(prefix && src.startsWith(prefix));
}
