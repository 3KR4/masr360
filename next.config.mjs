import path from "node:path";
import { fileURLToPath } from "node:url";

// This app lives inside the backend repo, which has its own package-lock.json.
// Without an explicit root Turbopack picks the parent folder as the workspace
// root (and warns on every build/dev start).
const projectRoot = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {
    root: projectRoot,
  },
  images: {
    // Vercel's image optimizer is NOT used (it answers 402 once the plan's
    // quota is used). Every image goes through components/ui/AppImage.jsx:
    // Cloudinary images get a srcset resized by Cloudinary, local files are
    // served as-is (pre-shrunk by scripts/optimize-images.mjs). Importing
    // next/image directly is blocked by eslint for that reason.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
      {
        protocol: "http",
        hostname: "**",
      },
    ],
  },

  // Static files in /public aren't fingerprinted, so they can't be "immutable",
  // but they rarely change: cache for 30 days, refresh in the background.
  async headers() {
    const security = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
      {
        key: "Permissions-Policy",
        value: "camera=(self), microphone=(), geolocation=(self)",
      },
    ];
    return [
      { source: "/:path*", headers: security },
      {
        source: "/:path*.(webp|png|jpg|jpeg|gif|svg|ico|avif|woff|woff2|ttf|otf|mp3|mp4|webm)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=2592000, stale-while-revalidate=604800",
          },
        ],
      },
    ];
  },

  async rewrites() {
    return [
      {
        source: "/api/v1/:path*",
        destination: "http://localhost:2005/api/v1/:path*",
      },
      {
        source: "/api/analytics/:path*",
        destination: "https://about.api.m360travel.com/api/analytics/:path*",
      },
      {
        source: "/api-proxy/:path*",
        destination: "http://101.46.70.242/:path*",
      },
    ];
  },
};

export default nextConfig;
