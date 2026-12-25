import type { NextConfig } from "next";
import { optimizedImageFolders } from "./src/shared/image-folders";

// Only the storefront's own image folders may go through the optimizer, and
// only without query strings, so it cannot be used to resize arbitrary URLs.
const imageFolders: readonly string[] = optimizedImageFolders;

const config: NextConfig = {
  // Docker builds use the minimal server; local Windows builds keep their usual output.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  turbopack: { root: process.cwd() },
  outputFileTracingRoot: process.cwd(),
  images: {
    // WebP only: AVIF is smaller but far slower to encode, which would delay the
    // first visitor after a deploy (e.g. the first ad click) on each image size.
    formats: ["image/webp"],
    // 45 is used for the faint (22% opacity) decorative page background; 75 for everything else.
    qualities: [45, 75],
    deviceSizes: [640, 828, 1080, 1280, 1600, 1920],
    imageSizes: [64, 96, 128, 192, 256, 384],
    // Static files and uploaded media are content-stable; refresh optimized copies daily.
    minimumCacheTTL: 86400,
    localPatterns: imageFolders.map(folder => ({ pathname: `/${folder}/**`, search: "" })),
  },
  async headers() {
    // Public static images rarely change; let browsers and any CDN keep them for a day
    // and serve a stale copy while refreshing for up to a week. Uploads set their own.
    return [...imageFolders.filter(folder => folder !== "media" && folder !== "uploads").map(folder => ({
      // Files only: /families and /about are also pages, and pages must never be kept.
      source: `/${folder}/:path*/:file([^/]+\\.[A-Za-z0-9]+)`,
      headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
    })),
    // The service worker must always be revalidated so fixes reach installed apps.
    { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }, { key: "Service-Worker-Allowed", value: "/" }] }];
  },
};

export default config;
