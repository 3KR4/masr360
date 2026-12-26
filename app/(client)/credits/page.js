import CreditsClient from "./CreditsClient";
import { buildSEO } from "@/utils/seo";

export const metadata = buildSEO({
  title: "My Credits | M360",
  description: "Your M360 credits: balance, what they are worth, and every credit earned or spent.",
  url: "/credits",
  image: "/brand/og-image.jpg",
  noindex: true,
});

export default function CreditsPage() {
  return <CreditsClient />;
}
