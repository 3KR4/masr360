import { SITE_URL } from "@/utils/seo";

// Served at /robots.txt. Account, checkout and admin pages carry no public
// content, so crawlers skip them.
export default function robots() {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/dashboard",
          "/api/",
          "/cart",
          "/booking",
          "/orders",
          "/credits",
          "/order-success",
          "/favorites",
          "/support-success",
          "/register",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
