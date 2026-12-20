import MarketplaceDetailsClient from "./MarketplaceDetailsClient";
import { getCachedProduct, buildSEO, toAbsoluteUrl } from "@/utils/seo";
import { parseTags } from "@/services/normalizers/productNormalizer";

/** product tags + its category (both languages), for search engines only */
const keywordsOf = (product) =>
  [
    ...new Set(
      [
        ...parseTags(product?.tags),
        product?.categoryTranslations?.EN?.name || product?.categoryName,
        product?.categoryTranslations?.AR?.name,
      ]
        .filter(Boolean)
        .map((k) => String(k).trim()),
    ),
  ];

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const slug = resolvedParams?.slug;
  const product = await getCachedProduct(slug);

  if (!product) {
    return buildSEO({
      title: "Egyptian Heritage Marketplace | Handmade Crafts & Souvenirs",
      description:
        "Shop authentic Egyptian handmade crafts, jewelry, home decor, and souvenirs made by talented local artisans on M360.",
      url: `/marketplace/${slug || ""}`,
    });
  }

  const productName =
    product?.translations?.EN?.name ||
    product?.name ||
    "Authentic Egyptian Craft";
  const productDesc =
    product?.translations?.EN?.desc ||
    product?.description ||
    product?.desc ||
    "";
  const pricePart = product?.price ? ` Price: ${product.price} EGP.` : "";

  const dynamicDescription = `Discover ${productName}, an authentic Egyptian product that celebrates local craftsmanship and heritage, available through M360.${pricePart}${
    productDesc ? ` ${productDesc.slice(0, 140).trim()}...` : ""
  }`;

  const image =
    product?.images?.[0] || product?.imgs?.[0] || "/brand/og-image.jpg";

  return buildSEO({
    title: `${productName} | M360 Marketplace`,
    description: dynamicDescription,
    image,
    url: `/marketplace/${slug}`,
    keywords: keywordsOf(product),
    extraOpenGraph: {
      type: "website",
    },
  });
}

/** schema.org Product, so search results can show price, stock and rating */
function productJsonLd(product, slug) {
  const price = Number(product.price) || 0;
  const sale = Number(product.sale) || 0;
  const apiFinal = Number(product.priceAfterDiscount);
  const finalPrice =
    sale > 0 && Number.isFinite(apiFinal) && apiFinal > 0
      ? apiFinal
      : sale > 0
        ? Math.round(price * (1 - sale / 100) * 100) / 100
        : price;
  const url = toAbsoluteUrl(`/marketplace/${slug}`);
  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product?.translations?.EN?.name || product.name,
    description: product?.translations?.EN?.desc || product.description || undefined,
    image: (product.images || []).filter(Boolean).map(toAbsoluteUrl),
    sku: product.id,
    keywords: keywordsOf(product).join(", ") || undefined,
    category: product.categoryTranslations?.EN?.name || product.categoryName || undefined,
    url,
    offers: {
      "@type": "Offer",
      url,
      price: finalPrice,
      priceCurrency: "EGP",
      availability:
        Number(product.stock) > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  };
  if (Number(product.reviewsCount) > 0 && Number(product.rate) > 0) {
    data.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: Number(product.rate).toFixed(1),
      reviewCount: Number(product.reviewsCount),
    };
  }
  // "<" escaped so the JSON can never close the script tag
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export default async function Page({ params }) {
  const resolvedParams = await params;
  const slug = resolvedParams?.slug;
  // same cached request as generateMetadata: the page arrives with the
  // product already in the HTML instead of a loading skeleton
  const product = await getCachedProduct(slug);
  return (
    <>
      {product && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: productJsonLd(product, slug) }}
        />
      )}
      <MarketplaceDetailsClient key={slug} slug={slug} initialProduct={product} />
    </>
  );
}
