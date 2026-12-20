"use client";
import { useContext, useEffect, useMemo, useRef, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import "@/styles/pages/place-details.css";
import "@/styles/pages/product-details.css";
import Navigations from "@/components/Navigations";
import ReviewSection from "@/components/reviews/ReviewSection";
import useTranslate from "@/Contexts/useTranslation";
import { mainContext } from "@/Contexts/mainContext";
import { useNotification } from "@/Contexts/NotificationContext";
import { getOne, getAll as getProducts } from "@/services/porducts/products.service";
import {
  normalizeProduct,
  getLocalizedSpecifications,
} from "@/services/normalizers/productNormalizer";
import useCart from "@/hooks/client/useCart";
import useFavoriet from "@/hooks/client/useFavoriet";
import {
  pickName,
  pickDesc,
  useShare,
  useHeaderOffset,
  useScrollSpy,
  Lightbox,
  DetailsEmpty,
  SectionTabs,
  AboutCard,
  RelatedRail,
} from "@/components/details/DetailsKit";
import {
  ProductStage,
  BuyBox,
  SpecsSection,
  MobileBuyBar,
  fmtPrice,
  finalPriceOf,
  stockStateOf,
  clampQty,
  flyToCart,
} from "@/components/product/ProductKit";
import { FaLayerGroup, FaTag, FaBoxesStacked, FaStar, FaStore } from "react-icons/fa6";

function ProductSkeleton() {
  return (
    <div className="place-page product-page is-loading" aria-busy="true">
      <div className="pd-top container">
        <div className="pd-stage">
          <div className="pd-main pp-shimmer" />
        </div>
        <div className="pp-card pd-buy">
          <div className="pp-line pp-shimmer w-30" />
          <div className="pp-line pp-shimmer w-80 tall" />
          <div className="pp-line pp-shimmer w-60" />
          <div className="pp-line pp-shimmer w-30 tall" />
          <div className="pp-line pp-shimmer" />
          <div className="pp-line pp-shimmer tall" />
        </div>
      </div>
    </div>
  );
}

/** Loads up to 8 other products of the same category. */
function useRelatedProducts(categoryId, selfId, locale) {
  const [items, setItems] = useState([]);
  useEffect(() => {
    if (!categoryId) return;
    let cancelled = false;
    getProducts({ page: 1, limit: 10, category: categoryId, lang: locale })
      .then((res) => {
        if (cancelled) return;
        setItems(
          (res?.products || [])
            .map(normalizeProduct)
            .filter((x) => x.id !== selfId)
            .slice(0, 8),
        );
      })
      .catch(() => !cancelled && setItems([]));
    return () => {
      cancelled = true;
    };
  }, [categoryId, selfId, locale]);
  return items;
}

export default function MarketplaceDetailsClient({ slug: propSlug, initialProduct = null }) {
  const t = useTranslate();
  // place-page strings first (share, photos, lightbox…), product ones on top
  const p = useMemo(
    () => ({ ...t.singelPages.placePage, ...t.singelPages.productPage }),
    [t],
  );
  const params = useParams();
  const slug = propSlug || params?.slug;
  const { locale } = useContext(mainContext);
  const { addNotification } = useNotification();
  const { addItem, isInCart, items: cartItems } = useCart();
  const { toggleItem, isFavorited } = useFavoriet();
  const pageRef = useRef(null);
  const stageRef = useRef(null);
  const ctaRef = useRef(null);

  // from the server when it could load it (page.js); refreshed in the
  // browser for the visitor's own data (e.g. what's already in their cart)
  const [product, setProduct] = useState(initialProduct);
  const [loading, setLoading] = useState(!initialProduct);
  const [lightbox, setLightbox] = useState(null);
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [favBusy, setFavBusy] = useState(false);

  useHeaderOffset(pageRef, loading);

  const fetchProduct = useCallback(
    async ({ silent = false } = {}) => {
      if (!slug) return;
      if (!silent) setLoading(true);
      try {
        const res = await getOne(slug);
        const raw = res.data?.data || res.data;
        setProduct(raw ? normalizeProduct(raw) : null);
      } catch (err) {
        console.error("Failed to fetch product:", err);
        if (!silent) setProduct(null);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [slug],
  );

  useEffect(() => {
    fetchProduct({ silent: !!initialProduct });
    // initialProduct only seeds the first render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchProduct]);

  const productId = product?.id;
  const related = useRelatedProducts(product?.category, productId, locale);

  const name = pickName(product, locale);
  const desc = pickDesc(product, locale);
  const categoryName =
    pickName({ translations: product?.categoryTranslations, name: product?.categoryName }, locale) || "";
  const images = useMemo(() => (product?.images || []).filter(Boolean), [product]);
  const specs = useMemo(
    () => getLocalizedSpecifications(product?.specifications, locale),
    [product, locale],
  );
  const rating = Number(product?.rate) || 0;
  const reviewsCount = Number(product?.reviewsCount) || 0;
  const stock = Number(product?.stock) || 0;
  const stockState = stockStateOf(stock);
  const cartLine = cartItems?.find((item) => item.id === productId);
  const inCart = !!product?.cartItem || (productId ? isInCart(productId) : false);
  const favorited = productId ? isFavorited("Product", productId) : false;
  const handleShare = useShare(name, addNotification, p.linkCopied);

  const categoryHref = product?.category
    ? `/marketplace?category=${product.category}&catLabel=${encodeURIComponent(categoryName)}`
    : "/marketplace";

  const tabs = useMemo(
    () => [
      { id: "overview", label: p.overview },
      { id: "specs", label: p.specsTab },
      { id: "reviews", label: p.reviewsTab },
    ],
    [p],
  );
  const [activeTab, goTo] = useScrollSpy(tabs, !loading && !!product);

  const handleAdd = async (amount) => {
    if (!productId || adding) return;
    if (inCart) return;
    setAdding(true);
    const added = await addItem(productId, clampQty(amount, stock));
    setAdding(false);
    if (!added) return;
    const activeImg = stageRef.current?.querySelector(".pd-slide.active img");
    flyToCart(activeImg || stageRef.current, activeImg?.currentSrc || images[0]);
    setProduct((prev) => (prev ? { ...prev, cartItem: { cartQuantity: amount } } : prev));
    setJustAdded(true);
  };

  // "Added ✓" settles into "View cart" after a moment
  useEffect(() => {
    if (!justAdded) return;
    const id = setTimeout(() => setJustAdded(false), 2600);
    return () => clearTimeout(id);
  }, [justAdded]);

  const handleFavorite = async () => {
    if (!productId || favBusy) return;
    setFavBusy(true);
    try {
      await toggleItem("Product", productId);
    } finally {
      setFavBusy(false);
    }
  };

  if (loading) return <ProductSkeleton />;
  if (!product) {
    return (
      <DetailsEmpty
        pageRef={pageRef}
        title={p.notFoundTitle}
        desc={p.notFoundDesc}
        backHref="/marketplace"
        backLabel={p.backTo}
        icon={FaStore}
      />
    );
  }

  const cart = {
    inCart,
    qtyInCart: cartLine?.quantity || product.cartItem?.cartQuantity || 1,
    adding,
    justAdded,
    onAdd: handleAdd,
  };
  const unit = finalPriceOf(product);

  return (
    <div className="place-page product-page" ref={pageRef}>
      <section className="pd-top container">
        <ProductStage
          images={images}
          name={name}
          sale={Number(product.sale) || 0}
          stockState={stockState}
          onOpen={setLightbox}
          stageRef={stageRef}
          p={p}
        />

        <div className="pd-buy-col">
          <BuyBox
            product={product}
            name={name}
            breadcrumb={
              <Navigations
                items={[
                  { name: t.header.marketplace, href: "/marketplace" },
                  categoryName && { name: categoryName, href: categoryHref },
                ].filter(Boolean)}
                container="no"
                linkLast
              />
            }
            rating={rating}
            reviewsCount={reviewsCount}
            onReviews={() => goTo("reviews")}
            qty={qty}
            onQty={setQty}
            cart={cart}
            favorite={{ on: favorited, busy: favBusy, onToggle: handleFavorite }}
            onShare={handleShare}
            ctaRef={ctaRef}
            p={p}
          />
        </div>
      </section>

      <SectionTabs tabs={tabs} active={activeTab} onPick={goTo} label={name} />

      <div className="pp-layout pd-layout container">
        <AboutCard
          eyebrow={p.aboutEyebrow}
          heading={p.aboutTitle}
          name={name}
          desc={desc}
          p={p}
          facts={[
            categoryName && {
              icon: product.categoryIcon ? null : FaLayerGroup,
              emoji: product.categoryIcon,
              label: p.category,
              value: categoryName,
            },
            { icon: FaTag, label: p.price, value: `${fmtPrice(unit)} ${p.currency}` },
            {
              icon: FaBoxesStacked,
              label: p.availability,
              value:
                stockState === "out"
                  ? p.outOfStock
                  : stockState === "low"
                    ? p.lowStock(stock)
                    : p.inStockCount(stock),
            },
            { icon: FaStar, label: p.rating, value: reviewsCount > 0 ? rating.toFixed(1) : "—" },
          ].filter(Boolean)}
        />

        <SpecsSection specs={specs} p={p} />
      </div>

      <div className="container">
        <ReviewSection
          productId={product.id}
          rating={rating}
          reviewsCount={reviewsCount}
          onReviewAdded={() => fetchProduct({ silent: true })}
        />
      </div>

      <RelatedRail
        items={related}
        type="product"
        eyebrow={p.moreSub}
        title={p.moreIn(categoryName)}
        seeAllHref={categoryHref}
        p={p}
      />

      <MobileBuyBar
        ctaRef={ctaRef}
        image={images[0]}
        name={name}
        product={product}
        cart={cart}
        onAdd={() => handleAdd(qty)}
        p={p}
      />

      {lightbox !== null && images.length > 0 && (
        <Lightbox
          images={images}
          index={lightbox}
          onChange={setLightbox}
          onClose={() => setLightbox(null)}
          title={name}
          p={p}
        />
      )}
    </div>
  );
}
