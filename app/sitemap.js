import { SITE_URL } from "@/utils/seo";

// Served at /sitemap.xml: the public pages plus every governorate, place,
// product, night and event from the API. Rebuilt at most once an hour.
export const revalidate = 3600;

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || "https://api.m360travel.com/api/v1";

const STATIC_ROUTES = [
  ["", 1, "daily"],
  ["/discover", 0.9, "weekly"],
  ["/places", 0.9, "daily"],
  ["/marketplace", 0.9, "daily"],
  ["/nights", 0.8, "daily"],
  ["/events", 0.8, "daily"],
  ["/games", 0.8, "weekly"],
  ["/about", 0.5, "monthly"],
  ["/support", 0.4, "monthly"],
  ["/privacy", 0.2, "yearly"],
  ["/terms", 0.2, "yearly"],
];

// [API collection, public path, priority]
const COLLECTIONS = [
  ["governorates", "/discover", 0.8],
  ["places", "/places", 0.7],
  ["products", "/marketplace", 0.6],
  ["nights", "/nights", 0.6],
  ["events", "/events", 0.6],
];

async function fetchIds(collection) {
  try {
    const res = await fetch(`${API_BASE}/${collection}?page=1&limit=100`, {
      next: { revalidate },
    });
    if (!res.ok) return [];
    const json = await res.json();
    const list = Array.isArray(json?.data) ? json.data : [];
    return list
      .map((item) => ({
        id: item?._id || item?.id,
        updatedAt: item?.updatedAt || item?.createdAt,
      }))
      .filter((item) => item.id);
  } catch {
    return [];
  }
}

export default async function sitemap() {
  const now = new Date();
  const pages = STATIC_ROUTES.map(([path, priority, changeFrequency]) => ({
    url: `${SITE_URL}${path}`,
    lastModified: now,
    changeFrequency,
    priority,
  }));

  const lists = await Promise.all(COLLECTIONS.map(([c]) => fetchIds(c)));
  lists.forEach((items, i) => {
    const [, path, priority] = COLLECTIONS[i];
    items.forEach(({ id, updatedAt }) => {
      pages.push({
        url: `${SITE_URL}${path}/${id}`,
        lastModified: updatedAt ? new Date(updatedAt) : now,
        changeFrequency: "weekly",
        priority,
      });
    });
  });

  return pages;
}
