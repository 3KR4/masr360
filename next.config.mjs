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
    // Serve images straight from their URLs. Vercel's image optimizer answers
    // 402 "OPTIMIZED_IMAGE_REQUEST_PAYMENT_REQUIRED" once the plan's quota is
    // used, which broke every <Image>. (A custom loaderFile isn't bundled by
    // Turbopack in this setup, so it isn't an option.) Cloudinary images are
    // size-capped in utils/cloudinary.js instead.
    unoptimized: true,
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
