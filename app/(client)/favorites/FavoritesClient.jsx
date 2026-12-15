"use client";
import Image from "next/image";
import Link from "next/link";
import React, { useContext, useEffect, useMemo, useState } from "react";
import Rating from "@mui/material/Rating";
import {
  FaHeart,
  FaHeartCrack,
  FaCartShopping,
  FaCheck,
  FaArrowRight,
  FaArrowLeft,
  FaLocationDot,
  FaCompass,
  FaStore,
  FaTag,
  FaBookmark,
} from "react-icons/fa6";
import DisplayPrice from "@/components/DisplayPrice";
import useFavoriet from "@/hooks/client/useFavoriet";
import useCart from "@/hooks/client/useCart";
import useTranslate from "@/Contexts/useTranslation";
import { mainContext } from "@/Contexts/mainContext";
import useRequireAuth from "@/hooks/client/useRequireAuth";
import { useRouter } from "next/navigation";
import "@/styles/pages/favorites.css";

const REMOVE_ANIM_MS = 420;

const pickImage = (value) => {
  if (!value) return null;
  if (typeof value === "string") return value;
  return value.url || value.secure_url || null;
};

const localized = (entity, locale) => {
  if (!entity || typeof entity !== "object") return null;
  const upper = String(locale || "EN").toUpperCase();
  return (
    entity.translations?.[upper] ||
    entity.translations?.[upper.toLowerCase()] ||
    entity.translations?.[locale] ||
    null
  );
};

export default function FavoritesClient() {
  // Account-only page: guests go to login and come back here afterwards
  useRequireAuth({ page: true });
  const { favoritesProducts, favoritesPlaces, favorites, removeItem, loading } = useFavoriet();
  const { addItem, isInCart } = useCart();
  const { locale } = useContext(mainContext);
  const router = useRouter();
  const t = useTranslate();
  const text = t.favorites;

  const [tab, setTab] = useState("all");
  const [removing, setRemoving] = useState(() => new Set());
  const [adding, setAdding] = useState(null);
  const [loadedOnce, setLoadedOnce] = useState(false);

  // After the first load, refetches (after a removal) don't blank the page
  useEffect(() => {
    if (!loading) setLoadedOnce(true);
  }, [loading]);

  const Arrow = locale === "AR" ? FaArrowLeft : FaArrowRight;
  const dateLocale = locale === "AR" ? "ar-EG" : "en-US";

  // When each item was saved (from the raw favourites list)
  const savedAt = useMemo(() => {
    const map = {};
    (favorites || []).forEach((f) => {
      const id = f?.targetId?._id || f?.targetId;
      if (id && f?.createdAt) map[id] = f.createdAt;
    });
    return map;
  }, [favorites]);

  const formatSaved = (id) => {
    const value = savedAt[id];
    if (!value) return "";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString(dateLocale, { month: "short", day: "numeric", year: "numeric" });
  };

  const productsCount = favoritesProducts.length;
  const placesCount = favoritesPlaces.length;
  const total = productsCount + placesCount;
  const showTabs = productsCount > 0 && placesCount > 0;
  const showProducts = tab === "all" || tab === "products";
  const showPlaces = tab === "all" || tab === "places";

  const handleRemove = (type, id) => {
    if (!id || removing.has(id)) return;
    setRemoving((prev) => new Set(prev).add(id));
    setTimeout(async () => {
      await removeItem(type, id);
      setRemoving((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }, REMOVE_ANIM_MS);
  };

  const handleCart = async (product) => {
    if (!product?.id) return;
    if (isInCart(product.id)) {
      router.push("/cart");
      return;
    }
    setAdding(product.id);
    try {
      await addItem(product.id, 1);
    } finally {
      setAdding(null);
    }
  };

  if (loading && !loadedOnce) {
    return (
      <div className="favorites favorites-page">
        <div className="container">
          <div className="fav-grid fav-grid--skeleton" aria-busy="true">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="fav-card is-skeleton">
                <span className="fav-sk fav-sk--media" />
                <div className="fav-card__body">
                  <span className="fav-sk w-40" />
                  <span className="fav-sk w-80 h-lg" />
                  <span className="fav-sk w-60" />
                  <span className="fav-sk w-100 h-btn" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="favorites favorites-page">
      <div className="title-holder pages container">
        <h1 className="main-title">
          <hr />
          {text.title}
          <hr />
        </h1>
        <p className="sub-title">{text.subtitle}</p>
      </div>

      <div className="container">
        {total === 0 ? (
          <div className="fav-empty">
            <span className="fav-empty__icon">
              <FaHeartCrack />
            </span>
            <h2 className="fav-empty__title">{text.empty.title}</h2>
            <p className="fav-empty__text">{text.empty.description}</p>
            <div className="fav-empty__btns">
              <Link href="/marketplace" className="main-button back-light-animation">
                <FaStore />
                {text.empty.buttons.marketplace}
              </Link>
              <Link href="/discover" className="main-button ghost">
                <FaCompass />
                {text.empty.buttons.egypt}
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="fav-toolbar">
              <div className="fav-toolbar__count">
                <span className="fav-toolbar__heart">
                  <FaHeart />
                </span>
                <div>
                  <strong>
                    {(text.savedCount || "{count} saved items").replace("{count}", total)}
                  </strong>
                  <span>{text.savedHint || "Everything you loved, in one place"}</span>
                </div>
              </div>

              {showTabs ? (
                <div className="fav-tabs" role="tablist">
                  {[
                    ["all", text.tabs?.all || "All", total],
                    ["products", text.tabs?.products || text.productsList, productsCount],
                    ["places", text.tabs?.places || text.placesList, placesCount],
                  ].map(([key, label, count]) => (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={tab === key}
                      className={`fav-tab ${tab === key ? "is-active" : ""}`}
                      onClick={() => setTab(key)}
                    >
                      {label}
                      <span className="fav-tab__count">{count}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <Link href="/marketplace" className="fav-explore">
                  {text.keepExploring || "Keep exploring"}
                  <Arrow />
                </Link>
              )}
            </div>

            {/* ---------- Products ---------- */}
            {showProducts && productsCount > 0 && (
              <section className="fav-section" key={`p-${tab}`}>
                {showTabs && tab === "all" && (
                  <h2 className="fav-section__title">
                    {text.productsList}
                    <span>{productsCount}</span>
                  </h2>
                )}
                <div className="fav-grid">
                  {favoritesProducts.map((item, index) => {
                    const tr = localized(item, locale);
                    const name = tr?.name || item?.name || "";
                    const category =
                      localized({ translations: item?.categoryTranslations }, locale)?.name ||
                      item?.categoryName ||
                      "";
                    const img = pickImage(item?.images?.[0]) || "/placeholder.png";
                    const out = Number(item?.stock || 0) <= 0;
                    const inCart = isInCart(item?.id);
                    const saved = formatSaved(item?.id);
                    const isRemoving = removing.has(item?.id);

                    return (
                      <article
                        key={item?.id}
                        className={`fav-card is-product ${isRemoving ? "is-removing" : ""} ${out ? "is-out" : ""}`}
                        style={{ "--i": Math.min(index, 10) }}
                      >
                        <div className="fav-card__media">
                          <Link href={`/marketplace/${item?.id}`} className="fav-card__img">
                            <Image src={img} alt={name} fill sizes="(max-width: 768px) 100vw, 340px" />
                          </Link>
                          {Number(item?.sale) > 0 && !out && (
                            <span className="fav-card__flag is-sale">
                              <bdi dir="ltr">-{item.sale}%</bdi>
                            </span>
                          )}
                          {out && (
                            <span className="fav-card__flag is-out">{t.mainCard.outOfStock}</span>
                          )}
                          <button
                            type="button"
                            className="fav-heart"
                            onClick={() => handleRemove("product", item?.id)}
                            disabled={isRemoving}
                            title={text.remove || "Remove from favorites"}
                            aria-label={text.remove || "Remove from favorites"}
                          >
                            <FaHeart className="fav-heart__full" />
                            <FaHeartCrack className="fav-heart__broken" />
                          </button>
                        </div>

                        <div className="fav-card__body">
                          <div className="fav-card__meta">
                            {category && (
                              <Link
                                href={`/marketplace?cat=${item?.category}`}
                                className="fav-chip"
                              >
                                <FaTag />
                                {category}
                              </Link>
                            )}
                            {saved && (
                              <span className="fav-card__saved">
                                <FaBookmark />
                                {saved}
                              </span>
                            )}
                          </div>

                          <Link href={`/marketplace/${item?.id}`} className="fav-card__name" title={name}>
                            {name}
                          </Link>

                          <div className="fav-card__rating">
                            {item?.rate > 0 ? (
                              <>
                                <Rating
                                  value={item?.rate || 0}
                                  precision={0.1}
                                  readOnly
                                  sx={{
                                    color: "var(--main-color)",
                                    fontSize: "17px",
                                    "& .MuiRating-iconEmpty": { color: "var(--second-color)" },
                                  }}
                                />
                                <span>
                                  {Number(item.rate).toFixed(1)} · {item?.reviewsCount || 0}{" "}
                                  {t.mainCard.reviews}
                                </span>
                              </>
                            ) : (
                              <span className="is-muted">
                                {text.noReviews || "No reviews yet"}
                              </span>
                            )}
                          </div>

                          <div className="fav-card__price">
                            <DisplayPrice price={item?.price} sale={item?.sale} stock={item?.stock} />
                          </div>

                          <div className="fav-card__actions">
                            <button
                              type="button"
                              className={`main-button fav-cart ${inCart ? "is-in" : ""}`}
                              onClick={() => handleCart(item)}
                              disabled={out || adding === item?.id}
                            >
                              {adding === item?.id ? (
                                <span className="fav-spinner" />
                              ) : inCart ? (
                                <FaCheck />
                              ) : (
                                <FaCartShopping />
                              )}
                              {out
                                ? t.mainCard.outOfStock
                                : inCart
                                  ? text.inCart || "In your cart"
                                  : text.addToCart || "Add to cart"}
                            </button>
                            <Link
                              href={`/marketplace/${item?.id}`}
                              className="fav-go"
                              aria-label={t.mainCard.seeProduct}
                              title={t.mainCard.seeProduct}
                            >
                              <Arrow />
                            </Link>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}

            {/* ---------- Places ---------- */}
            {showPlaces && placesCount > 0 && (
              <section className="fav-section" key={`pl-${tab}`}>
                {showTabs && tab === "all" && (
                  <h2 className="fav-section__title">
                    {text.placesList}
                    <span>{placesCount}</span>
                  </h2>
                )}
                <div className="fav-grid">
                  {favoritesPlaces.map((item, index) => {
                    const id = item?._id || item?.id;
                    const tr = localized(item, locale);
                    const name = tr?.name || item?.name || "";
                    const desc = tr?.desc || tr?.description || item?.desc || item?.description || "";
                    const img =
                      pickImage(item?.imgs?.[0]) || pickImage(item?.images?.[0]) || "/placeholder.png";
                    const gov =
                      localized(item?.governorate, locale)?.name || item?.governorate?.name || "";
                    const saved = formatSaved(id);
                    const isRemoving = removing.has(id);

                    return (
                      <article
                        key={id}
                        className={`fav-card is-place ${isRemoving ? "is-removing" : ""}`}
                        style={{ "--i": Math.min(index, 10) }}
                      >
                        <div className="fav-card__media">
                          <Link href={`/places/${id}`} className="fav-card__img">
                            <Image src={img} alt={name} fill sizes="(max-width: 768px) 100vw, 340px" />
                          </Link>
                          <button
                            type="button"
                            className="fav-heart"
                            onClick={() => handleRemove("place", id)}
                            disabled={isRemoving}
                            title={text.remove || "Remove from favorites"}
                            aria-label={text.remove || "Remove from favorites"}
                          >
                            <FaHeart className="fav-heart__full" />
                            <FaHeartCrack className="fav-heart__broken" />
                          </button>
                        </div>

                        <div className="fav-card__body">
                          <div className="fav-card__meta">
                            {gov && (
                              <span className="fav-chip">
                                <FaLocationDot />
                                {gov}
                              </span>
                            )}
                            {saved && (
                              <span className="fav-card__saved">
                                <FaBookmark />
                                {saved}
                              </span>
                            )}
                          </div>
                          <Link href={`/places/${id}`} className="fav-card__name" title={name}>
                            {name}
                          </Link>
                          {desc && <p className="fav-card__desc">{desc}</p>}
                          <div className="fav-card__actions">
                            <Link href={`/places/${id}`} className="main-button fav-cart">
                              {t.mainCard.seeDetails}
                              <Arrow />
                            </Link>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
