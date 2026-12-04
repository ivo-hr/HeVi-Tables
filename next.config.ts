import type { NextConfig } from "next";

function supabaseOrigin() {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").origin;
  } catch {
    return "";
  }
}

// Images may only come from this site, in-browser previews and this
// project's Supabase Storage, so a user-supplied URL cannot load a tracking
// pixel from somewhere else.
const contentSecurityPolicy = [
  `img-src 'self' data: blob: ${supabaseOrigin()}`.trim(),
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
  "form-action 'self'"
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()"
  }
];

function storageImagePattern() {
  try {
    const url = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "");
    return {
      pattern: new URL(`${url.origin}/storage/v1/object/public/**`),
      isLocal: ["127.0.0.1", "localhost"].includes(url.hostname)
    };
  } catch {
    return null;
  }
}

const storageImages = storageImagePattern();

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Avatars and covers are resized to thumbnail size (Netlify Image CDN in
  // production) instead of shipping the 512 px original. Only this project's
  // public Storage is allowed; see lib/storage-image.ts.
  images: {
    remotePatterns: storageImages ? [storageImages.pattern] : [],
    // Only the sizes the app actually shows, so few variants get generated.
    imageSizes: [48, 64, 96, 128, 256, 384],
    deviceSizes: [640, 828, 1080],
    // Every upload gets a new file name, so a resized copy never goes stale.
    minimumCacheTTL: 31 * 24 * 60 * 60,
    // Local development serves Storage from 127.0.0.1.
    dangerouslyAllowLocalIP: storageImages?.isLocal ?? false
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "5mb"
    },
    // Keep visited pages in the client router cache so back/forward and
    // tab hopping are instant. Every mutation calls revalidatePath(), which
    // clears this cache, so nobody sees stale data after changing something.
    staleTimes: {
      dynamic: 30,
      static: 300
    }
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders
      },
      {
        source: "/sw.js",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate"
          },
          { key: "Service-Worker-Allowed", value: "/" }
        ]
      }
    ];
  }
};

export default nextConfig;
