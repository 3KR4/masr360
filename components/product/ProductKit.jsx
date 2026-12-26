"use client";
/**
 * Building blocks of the marketplace product page (/marketplace/[slug]).
 * Visual language shared with the other details pages (DetailsKit,
 * styles/pages/place-details.css); product-only styles live in
 * styles/pages/product-details.css under .product-page.
 */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "@/components/ui/AppImage";
import StarRating from "@/components/ui/StarRating";
import CreditsNudge from "@/components/credits/CreditsNudge";
import {
  FaMinus,
  FaPlus,
  FaCartShopping,
  FaCheck,
  FaHeart,
  FaRegHeart,
  FaShareNodes,
  FaExpand,
  FaChevronLeft,
  FaChevronRight,
  FaTag,
  FaTruckFast,
  FaHandSparkles,
  FaBoxOpen,
  FaCircleInfo,
  FaArrowRight,
} from "react-icons/fa6";

/* ---------------------------------------------------------------- helpers */

const priceFormatter = new Intl.NumberFormat("en-EG", { maximumFractionDigits: 2 });
export const fmtPrice = (n) => priceFormatter.format(Number(n) || 0);

/** Price after the discount: the API's value when it sends one. */
export const finalPriceOf = (product) => {
  const price = Number(product?.price) || 0;
  const sale = Number(product?.sale) || 0;
  const api = Number(product?.priceAfterDiscount);
  if (sale > 0 && Number.isFinite(api) && api > 0) return api;
  return sale > 0 ? Math.round(price * (1 - sale / 100) * 100) / 100 : price;
};

/** 1 … stock (at least 1) */
export const clampQty = (qty, stock) =>
  Math.min(Math.max(1, Number(qty) || 1), Math.max(1, Number(stock) || 0));

export const stockStateOf = (stock) => {
  const n = Number(stock) || 0;
  if (n <= 0) return "out";
  if (n < 5) return "low";
  return "in";
};

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Sends a copy of the product photo flying into the cart icon (header on
 * desktop, bottom nav on phones), then gives the icon a little bounce.
 */
export function flyToCart(fromEl, imageSrc) {
  if (!fromEl || !imageSrc || prefersReducedMotion()) return;
  const target = [
    ...document.querySelectorAll("header .btn.cart, .bottom-mobile-header .bottom-cart-wrapper"),
  ].find((el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  });
  if (!target) return;

  const from = fromEl.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const size = Math.min(from.width, from.height, 220);
  const ghost = document.createElement("img");
  ghost.src = imageSrc;
  ghost.alt = "";
  ghost.className = "pd-fly-ghost";
  Object.assign(ghost.style, {
    width: `${size}px`,
    height: `${size}px`,
    left: `${from.left + from.width / 2 - size / 2}px`,
    top: `${from.top + from.height / 2 - size / 2}px`,
  });
  document.body.appendChild(ghost);

  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const anim = ghost.animate(
    [
      { transform: "translate(0, 0) scale(1)", opacity: 1, offset: 0 },
      { transform: `translate(${dx * 0.35}px, ${dy * 0.35 - 90}px) scale(0.55)`, opacity: 1, offset: 0.45 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.08)`, opacity: 0.4, offset: 1 },
    ],
    { duration: 850, easing: "cubic-bezier(0.55, 0, 0.35, 1)" },
  );
  anim.onfinish = () => {
    ghost.remove();
    target.classList.remove("pd-cart-bump");
    // restart the bump even on a quick second add
    void target.offsetWidth;
    target.classList.add("pd-cart-bump");
    setTimeout(() => target.classList.remove("pd-cart-bump"), 700);
  };
  anim.oncancel = () => ghost.remove();
}

/* ---------------------------------------------------------------- stage */

/**
 * Photo stage. Desktop: cross-fading slides, hover zoom that follows the
 * pointer, a thumbnail column. Phones: a native swipe track with dots.
 */
export function ProductStage({ images, name, sale, stockState, onOpen, p, stageRef }) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(false);
  const mainRef = useRef(null);
  const trackRef = useRef(null);
  const frame = useRef(0);
  const total = images.length;

  const go = (dir) => setActive((i) => (i + dir + total) % total);

  // phones: the dots follow the swipe position
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const onScroll = () => {
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(() => {
        const w = track.clientWidth || 1;
        const idx = Math.round(Math.abs(track.scrollLeft) / w);
        setActive((cur) => (cur === idx ? cur : Math.min(total - 1, Math.max(0, idx))));
      });
    };
    track.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      track.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame.current);
    };
  }, [total]);

  const pickThumb = (i) => {
    setActive(i);
    // keep the phone track in step when a dot is tapped
    const track = trackRef.current;
    if (track && getComputedStyle(track).overflowX !== "visible") {
      const rtl = document.documentElement.dir === "rtl";
      track.scrollTo({ left: (rtl ? -1 : 1) * i * track.clientWidth, behavior: "smooth" });
    }
  };

  const onMove = (e) => {
    const el = mainRef.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--zx", `${((e.clientX - r.left) / r.width) * 100}%`);
    el.style.setProperty("--zy", `${((e.clientY - r.top) / r.height) * 100}%`);
  };

  return (
    <div className={`pd-stage ${total > 1 ? "has-thumbs" : ""}`} ref={stageRef}>
      {total > 1 && (
        <div className="pd-thumbs" role="tablist" aria-label={p.photos}>
          {images.map((img, i) => (
            <button
              type="button"
              key={img + i}
              role="tab"
              aria-selected={i === active}
              aria-label={`${p.photos} ${i + 1}`}
              className={i === active ? "active" : ""}
              onClick={() => pickThumb(i)}
              style={{ "--i": i }}
            >
              <Image src={img} alt="" fill sizes="90px" />
            </button>
          ))}
        </div>
      )}

      <div
        ref={mainRef}
        className={`pd-main ${zoom ? "is-zooming" : ""}`}
        onPointerEnter={(e) => e.pointerType === "mouse" && setZoom(true)}
        onPointerLeave={() => setZoom(false)}
        onPointerMove={onMove}
      >
        <div className="pd-track" ref={trackRef}>
          {total > 0 ? (
            images.map((img, i) => (
              <button
                type="button"
                key={img + i}
                className={`pd-slide ${i === active ? "active" : ""}`}
                onClick={() => onOpen(i)}
                aria-label={`${p.expand}: ${name} ${i + 1}`}
                tabIndex={i === active ? 0 : -1}
              >
                <Image
                  src={img}
                  alt={i === 0 ? name : `${name} ${i + 1}`}
                  fill
                  priority={i === 0}
                  sizes="(max-width: 992px) 100vw, 640px"
                />
              </button>
            ))
          ) : (
            <div className="pd-slide active pd-slide-empty">
              <FaBoxOpen />
            </div>
          )}
        </div>

        {sale > 0 && stockState !== "out" && (
          <span className="pd-ribbon">
            <strong dir="ltr">-{sale}%</strong> {p.off}
          </span>
        )}
        {stockState === "out" && <span className="pd-ribbon is-out">{p.soldOut}</span>}

        {total > 0 && (
          <button type="button" className="pd-expand" onClick={() => onOpen(active)} aria-label={p.expand} title={p.expand}>
            <FaExpand />
          </button>
        )}

        {total > 1 && (
          <>
            <button type="button" className="pd-nav prev" onClick={() => go(-1)} aria-label={p.prev}>
              <FaChevronLeft />
            </button>
            <button type="button" className="pd-nav next" onClick={() => go(1)} aria-label={p.next}>
              <FaChevronRight />
            </button>
            <span className="pd-counter" aria-hidden="true">
              {active + 1} / {total}
            </span>
            <div className="pd-dots" aria-hidden="true">
              {images.map((img, i) => (
                <span key={img + i} className={i === active ? "active" : ""} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- buy box */

function QuantityStepper({ value, max, onChange, p }) {
  return (
    <div className="pd-qty">
      <span className="pd-qty-label">{p.quantity}</span>
      <div className="pd-stepper">
        <button
          type="button"
          onClick={() => onChange(value - 1)}
          disabled={value <= 1}
          aria-label={p.decrease}
        >
          <FaMinus />
        </button>
        <output aria-live="polite" key={value}>
          {value}
        </output>
        <button
          type="button"
          onClick={() => onChange(value + 1)}
          disabled={value >= max}
          aria-label={p.increase}
        >
          <FaPlus />
        </button>
      </div>
      {value >= max && max > 1 && <span className="pd-qty-max">{p.maxReached(max)}</span>}
    </div>
  );
}

export function StockStatus({ stock, p }) {
  const state = stockStateOf(stock);
  const label =
    state === "out" ? p.outOfStock : state === "low" ? p.lowStock(Number(stock)) : p.inStock;
  return (
    <span className={`pd-stock is-${state}`}>
      <span className="pd-stock-dot" aria-hidden="true" />
      <span>{label}</span>
      {state === "in" && <small>· {p.inStockCount(Number(stock))}</small>}
    </span>
  );
}

/**
 * The sticky purchase card.
 * qty / onQty: chosen quantity (shared with the mobile bar)
 * cart: { inCart, qtyInCart, adding, justAdded, onAdd(qty) }
 * favorite: { on, busy, onToggle }
 */
export function BuyBox({
  product,
  name,
  breadcrumb,
  rating,
  reviewsCount,
  onReviews,
  qty,
  onQty,
  cart,
  favorite,
  onShare,
  ctaRef,
  p,
}) {
  const stock = Number(product.stock) || 0;
  const stockState = stockStateOf(stock);
  const sale = Number(product.sale) || 0;
  const price = Number(product.price) || 0;
  const unit = finalPriceOf(product);
  const saved = Math.max(0, price - unit);
  const safeQty = clampQty(qty, stock);

  return (
    <div className="pp-card pd-buy">
      {breadcrumb}

      <h1 className="pd-title">{name}</h1>

      <button type="button" className="pd-rating-row" onClick={onReviews}>
        {reviewsCount > 0 && <StarRating value={rating} size={17} />}
        {reviewsCount > 0 ? (
          <span>
            <strong>{rating.toFixed(1)}</strong> · {p.reviewsCount(reviewsCount)}
          </span>
        ) : (
          <span>
            {p.noReviews} · <u>{p.noReviewsTitle}</u>
          </span>
        )}
      </button>

      {/* old price + discount, the price you pay, then what you save */}
      <div className={`pd-price${sale > 0 ? " has-sale" : ""}`}>
        {sale > 0 && (
          <div className="pd-price-was">
            <s>
              {fmtPrice(price)} <small>{p.currency}</small>
            </s>
            <span className="pd-off" dir="ltr">-{sale}%</span>
          </div>
        )}
        <div className="pd-price-main">
          <strong>{fmtPrice(unit)}</strong>
          <small>{p.currency}</small>
        </div>
        {sale > 0 && (
          <span className="pd-save">
            <FaTag aria-hidden="true" />
            {p.save(`${fmtPrice(saved)} ${p.currency}`)}
          </span>
        )}
      </div>

      <StockStatus stock={stock} p={p} />

      {stockState === "out" ? (
        <p className="pp-note pd-out-note">
          <FaCircleInfo />
          {p.outOfStockSub}
        </p>
      ) : cart.inCart ? (
        <p className="pd-in-cart">
          <FaCheck /> {p.inCart(cart.qtyInCart)}
        </p>
      ) : (
        <QuantityStepper value={safeQty} max={stock} onChange={(v) => onQty(clampQty(v, stock))} p={p} />
      )}

      {stockState !== "out" && !cart.inCart && safeQty > 1 && (
        <div className="pd-total">
          <span>{p.total}</span>
          <strong key={safeQty}>
            {fmtPrice(unit * safeQty)} <small>{p.currency}</small>
          </strong>
        </div>
      )}

      <div className="pd-cta" ref={ctaRef}>
        <CartButton cart={cart} stockState={stockState} onAdd={() => cart.onAdd(safeQty)} p={p} />
        <button
          type="button"
          className={`pd-icon-btn ${favorite.on ? "is-on" : ""}`}
          onClick={favorite.onToggle}
          aria-pressed={favorite.on}
          aria-label={favorite.on ? p.saved : p.favorite}
          title={favorite.on ? p.saved : p.favorite}
          disabled={favorite.busy}
        >
          {favorite.on ? <FaHeart /> : <FaRegHeart />}
        </button>
        <button type="button" className="pd-icon-btn" onClick={onShare} aria-label={p.share} title={p.share}>
          <FaShareNodes />
        </button>
      </div>

      {stockState !== "out" && (
        <CreditsNudge
          total={unit * (cart.inCart ? cart.qtyInCart : safeQty)}
          className="pd-credits"
        />
      )}

      <ul className="pd-trust">
        <li>
          <FaTruckFast />
          <span>
            <strong>{p.trustDelivery}</strong>
            <small>{p.trustDeliverySub}</small>
          </span>
        </li>
        <li>
          <FaHandSparkles />
          <span>
            <strong>{p.trustAuthentic}</strong>
            <small>{p.trustAuthenticSub}</small>
          </span>
        </li>
      </ul>
    </div>
  );
}

/** Add → adding → added ✓ → view cart. */
export function CartButton({ cart, stockState, onAdd, p, compact = false }) {
  if (stockState === "out") {
    return (
      <button type="button" className="main-button pd-cart-btn is-disabled" disabled>
        <FaBoxOpen />
        <span>{p.soldOut}</span>
      </button>
    );
  }
  if (cart.justAdded) {
    return (
      <Link href="/cart" className="main-button pd-cart-btn is-added">
        <FaCheck />
        <span>{compact ? p.viewCart : p.added}</span>
      </Link>
    );
  }
  if (cart.inCart) {
    return (
      <Link href="/cart" className="main-button pd-cart-btn is-view">
        <FaCartShopping />
        <span>{p.viewCart}</span>
        <FaArrowRight className="pp-flip-rtl" />
      </Link>
    );
  }
  return (
    <button
      type="button"
      className="main-button pd-cart-btn"
      onClick={onAdd}
      disabled={cart.adding}
      aria-busy={cart.adding}
    >
      {cart.adding ? <span className="pd-spinner" aria-hidden="true" /> : <FaCartShopping />}
      <span>{cart.adding ? p.adding : p.addToCart}</span>
    </button>
  );
}

/* ---------------------------------------------------------------- specs */

export function SpecsSection({ specs, p }) {
  return (
    <section id="pp-specs" className="pp-card pd-specs">
      <div className="pp-section-head">
        <div>
          <span className="pp-eyebrow">{p.specsEyebrow}</span>
          <h2 className="pp-h2">{p.specsTitle}</h2>
        </div>
      </div>
      {specs.length > 0 ? (
        <dl className="pd-spec-list">
          {specs.map((spec, i) => (
            <div key={`${spec.key}-${i}`} style={{ "--i": i }}>
              <dt>{spec.key}</dt>
              <dd>{spec.value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="pp-muted">{p.specsEmpty}</p>
      )}
    </section>
  );
}

/* ---------------------------------------------------------------- mobile bar */

/**
 * Phones & tablets: once the buy box's button scrolls away, a slim bar with
 * the price and the cart button rises above the bottom navigation.
 */
export function MobileBuyBar({ ctaRef, image, name, product, cart, onAdd, p }) {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ctaRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => {
      // only after scrolling past it, not before reaching it
      setShown(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [ctaRef]);

  useEffect(() => {
    const root = document.documentElement;
    if (shown) root.dataset.buybar = "on";
    else delete root.dataset.buybar;
    return () => {
      delete root.dataset.buybar;
    };
  }, [shown]);

  const stockState = stockStateOf(product.stock);
  return (
    <div className={`pd-buybar ${shown ? "is-shown" : ""}`} aria-hidden={!shown} inert={!shown}>
      {image && (
        <span className="pd-buybar-thumb">
          <Image src={image} alt="" fill sizes="48px" />
        </span>
      )}
      <span className="pd-buybar-info">
        <small>{name}</small>
        <strong>
          {fmtPrice(finalPriceOf(product))} <em>{p.currency}</em>
        </strong>
      </span>
      <CartButton cart={cart} stockState={stockState} onAdd={onAdd} p={p} compact />
    </div>
  );
}
