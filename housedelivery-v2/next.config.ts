import type { NextConfig } from "next";

const deploymentId =
  process.env.VERCEL_DEPLOYMENT_ID ??
  process.env.VERCEL_URL ??
  process.env.VERCEL_GIT_COMMIT_SHA;

const nextConfig: NextConfig = {
  // Keep cached clients on one deployment. Next.js uses this value to
  // cache-bust assets and hard-navigate when route data comes from a newer
  // deployment, avoiding stale-client/new-server version skew.
  deploymentId,
  serverExternalPackages: ["@sparticuz/chromium", "playwright-core"],
  outputFileTracingIncludes: {
    "/api/lookbooks/personalized-pdf": [
      "./node_modules/@sparticuz/chromium/bin/**/*",
      "./node_modules/playwright-core/browsers.json",
    ],
    "/lookbook/*/pdf": [
      "./node_modules/@sparticuz/chromium/bin/**/*",
      "./node_modules/playwright-core/browsers.json",
    ],
    "/internal/project-review/*/opportunity-report/pdf": [
      "./node_modules/@sparticuz/chromium/bin/**/*",
      "./node_modules/playwright-core/browsers.json",
    ],
    "/internal/project-review/*/lou/*/pdf": [
      "./node_modules/@sparticuz/chromium/bin/**/*",
      "./node_modules/playwright-core/browsers.json",
    ],
  },
  async redirects() {
    return [{ source: "/executive/index.html", destination: "/executive", permanent: true }];
  },
  async rewrites() {
    // Keep the executive experience independent of the main application layout.
    return [{ source: "/executive", destination: "/executive/index.html" }];
  },
  async headers() {
    return [
      {
        source: "/lookbook/personalized-print",
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
        ],
      },
      {
        source: "/lookbook/:configurationId([a-fA-F0-9-]{36})/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
        ],
      },
      {
        source: "/internal/project-review/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store, max-age=0" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
        ],
      },
    ];
  },
  turbopack: {
    root: __dirname,
  },
  images: {
    // Keep every generated derivative in the high-fidelity range. Images that
    // require exact source pixels (logos and Visual Guide boards) opt out of
    // recompression at the component level.
    qualities: [90, 95, 100],
    // Prefer AVIF for high-fidelity photos; retain WebP for compatible delivery.
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "img1.wsimg.com",
        port: "",
        pathname: "/isteam/ip/**",
        search: "",
      },
    ],
  },
};

export default nextConfig;
