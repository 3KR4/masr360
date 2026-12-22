import "@/styles/pages/home.css";
import LandingSwiper from "@/components/home/LandingSwiper";
import WhatIsM360 from "@/components/home/WhatIsM360";
import BadgeQuest from "@/components/home/BadgeQuest";
import Categories from "@/components/home/Categories";
import Governorates from "@/components/home/Governorates";
import Places from "@/components/home/Places";
import MarketplaceShowcase from "@/components/home/MarketplaceShowcase";
import { normalizeProduct } from "@/services/normalizers/productNormalizer";
import Nights from "@/components/home/Nights";
import Events from "@/components/home/Events";
import Games from "@/components/home/Games";
import { buildSEO } from "@/utils/seo";

export const metadata = buildSEO({
  title: "M360 - Explore Egypt | Places, Culture, Events & Marketplace",
  description:
    "M360 is your ultimate interactive platform to explore Egypt. Discover historic places, vibrant nightlife, authentic marketplace products, upcoming events, and cultural games.",
  url: "/",
  image: "/brand/og-image.jpg",
});

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || "https://api.m360travel.com/api/v1";

// Hero slides are fetched here, on the server, so the first slide's image is
// in the HTML and preloaded — fetching them in the browser delayed the LCP
// image until after hydration + the API call. Cached for 5 minutes.
async function getHeroSlides() {
  try {
    const res = await fetch(`${API_BASE}/slides?page=1&limit=20`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return null;
    const json = await res.json();
    const list = Array.isArray(json?.data) ? json.data : Array.isArray(json) ? json : [];
    const active = list.filter((s) => s?.isActive !== false);
    return active.length ? active : null;
  } catch {
    return null;
  }
}

// Newest marketplace pieces for the home showcase, in the first HTML too.
const SHOWCASE_LIMIT = 12; // keep in step with components/home/MarketplaceShowcase.jsx
async function getShowcaseProducts() {
  try {
    const res = await fetch(
      `${API_BASE}/products?page=1&limit=${SHOWCASE_LIMIT}&sort=createdAt%2Cdesc`,
      { next: { revalidate: 300 } },
    );
    if (!res.ok) return null;
    const json = await res.json();
    const list = Array.isArray(json?.data)
      ? json.data
      : Array.isArray(json?.products)
        ? json.products
        : [];
    return {
      products: list.map(normalizeProduct),
      total: Number(json?.total) || list.length,
    };
  } catch {
    return null;
  }
}

export default async function Home() {
  const [heroSlides, showcase] = await Promise.all([
    getHeroSlides(),
    getShowcaseProducts(),
  ]);
  return (
    <>
      <LandingSwiper initialSlides={heroSlides} />
      <WhatIsM360 />
      <BadgeQuest />
      <Games />
      <MarketplaceShowcase
        initialProducts={showcase?.products || null}
        initialTotal={showcase?.total || 0}
      />
      <Categories />
      <Governorates />
      <Places />
      <Nights />
      <Events />
    </>
  );
}
