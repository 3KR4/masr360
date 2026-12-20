"use client";
/**
 * Home page marketplace section: what the marketplace is, plus the newest
 * pieces in a bento grid (one featured card, the rest beside it; a swipe
 * row on phones). Products come from the server (app/(client)/page.js) so
 * they are in the first HTML; the browser only fetches them if that failed.
 */
import { useContext, useEffect, useState } from "react";
import Link from "next/link";
import Image from "@/components/ui/AppImage";
import {
  FaArrowRight,
  FaHandSparkles,
  FaTruckFast,
  FaStar,
} from "react-icons/fa6";
import useTranslate from "@/Contexts/useTranslation";
import { mainContext } from "@/Contexts/mainContext";
import { getAll as getProducts } from "@/services/porducts/products.service";
import { normalizeProduct } from "@/services/normalizers/productNormalizer";
import "@/styles/components/marketplace-showcase.css";

const SHOWCASE_LIMIT = 3; // keep in step with app/(client)/page.js

const priceFormatter = new Intl.NumberFormat("en-EG", {
  maximumFractionDigits: 2,
});
const fmt = (n) => priceFormatter.format(Number(n) || 0);

const pick = (obj, locale) =>
  obj?.translations?.[locale]?.name ||
  obj?.translations?.[String(locale).toLowerCase()]?.name ||
  obj?.name ||
  "";

const finalPrice = (product) => {
  const price = Number(product?.price) || 0;
  const sale = Number(product?.sale) || 0;
  const api = Number(product?.priceAfterDiscount);
  if (sale > 0 && Number.isFinite(api) && api > 0) return api;
  return sale > 0 ? Math.round(price * (1 - sale / 100) * 100) / 100 : price;
};

function ShowcaseCard({ product, featured, index, s, locale }) {
  const name = pick(product, locale);
  const category = pick(
    { translations: product.categoryTranslations, name: product.categoryName },
    locale,
  );
  const sale = Number(product.sale) || 0;
  const stock = Number(product.stock) || 0;
  const unit = finalPrice(product);
  const image = product.images?.[0];

  return (
    <Link
      href={`/marketplace/${product.id}`}
      className={`mkt-card${featured ? " is-featured" : ""}${stock <= 0 ? " is-sold" : ""}`}
      style={{ "--i": index }}
      aria-label={`${name} — ${fmt(unit)} ${s.currency}`}
    >
      <div className="mkt-card-media">
        {image && (
          <Image
            src={image}
            alt={name}
            fill
            sizes={
              featured
                ? "(max-width: 768px) 82vw, (max-width: 1100px) 60vw, 40vw"
                : "(max-width: 768px) 82vw, (max-width: 1100px) 40vw, 24vw"
            }
          />
        )}
      </div>
      <span className="mkt-card-shade" aria-hidden="true" />

      <div className="mkt-card-top">
        {category && (
          <span className="mkt-chip">
            {product.categoryIcon && (
              <span aria-hidden="true">{product.categoryIcon}</span>
            )}
            {category}
          </span>
        )}
        {stock <= 0 ? (
          <span className="mkt-flag is-sold">{s.soldOut}</span>
        ) : sale > 0 ? (
          <span className="mkt-flag">{s.off(sale)}</span>
        ) : null}
      </div>

      <div className="mkt-card-body">
        {featured && (
          <span className="mkt-featured">
            <FaStar aria-hidden="true" />
            {s.featured}
          </span>
        )}
        <h3 className="mkt-card-name">{name}</h3>
        <div className="mkt-card-foot">
          <span className="mkt-price">
            <strong>{fmt(unit)}</strong>
            <small>{s.currency}</small>
            {sale > 0 && <s>{fmt(product.price)}</s>}
          </span>
          {stock > 0 && stock < 5 && (
            <span className="mkt-stock">{s.lowStock(stock)}</span>
          )}
          <span className="mkt-go" aria-hidden="true">
            <FaArrowRight />
          </span>
        </div>
      </div>
    </Link>
  );
}

export default function MarketplaceShowcase({ initialProducts, initialTotal }) {
  const { locale } = useContext(mainContext);
  const t = useTranslate();
  const s = t.sectionsTitles.marketplace_showcase;

  const [fetched, setFetched] = useState(null);
  const products = initialProducts || fetched?.products || [];
  const total = initialProducts ? initialTotal : fetched?.total;

  // only when the server could not load them
  useEffect(() => {
    if (initialProducts) return;
    let alive = true;
    (async () => {
      try {
        const res = await getProducts({
          page: 1,
          limit: SHOWCASE_LIMIT,
          sort: "createdAt,desc",
        });
        if (!alive) return;
        setFetched({
          products: (res.products || []).map(normalizeProduct),
          total: res.totalCount || 0,
        });
      } catch {
        if (alive) setFetched({ products: [], total: 0 });
      }
    })();
    return () => {
      alive = false;
    };
  }, [initialProducts]);

  if (!products.length) return null;

  const shown = products.slice(0, SHOWCASE_LIMIT);
  const count = Math.max(Number(total) || 0, shown.length);

  return (
    <section className="mkt-showcase container" aria-labelledby="mkt-title">
      <div className="mkt-shell">
        <div className="mkt-intro">
          <span className="mkt-eyebrow">{s.eyebrow}</span>
          <h2 id="mkt-title" className="mkt-title">
            {s.title}
          </h2>
          <p className="mkt-sub">{s.subtitle}</p>

          <ul className="mkt-points">
            <li>
              <FaHandSparkles aria-hidden="true" />
              {s.pointHandmade}
            </li>
            <li>
              <FaTruckFast aria-hidden="true" />
              {s.pointDoor}
            </li>
          </ul>

          <div className="mkt-cta">
            <Link href="/marketplace" className="main-button mkt-browse">
              {s.browse}
              <FaArrowRight aria-hidden="true" />
            </Link>
            <small className="mkt-count">{s.moreCount(count)}</small>
          </div>
        </div>

        <div className="mkt-grid" data-count={shown.length}>
          {shown.map((product, i) => (
            <ShowcaseCard
              key={product.id}
              product={product}
              featured={i === 0 && shown.length > 1}
              index={i}
              s={s}
              locale={locale}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
