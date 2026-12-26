"use client";
/**
 * Home page marketplace section, full width like the categories rail.
 *
 * Desktop: a row of tall "bazaar stall" panels, one per product. One panel is
 * open (wide, with name, price and stock), the one after it half open, and
 * the rest are narrow strips showing only the (darkened) photo. At most 5
 * panels show at once (the open one, 2 before, 2 after); the row slides as
 * the open panel moves on by itself. Pointing at / focusing the rail doubles
 * the step time instead of stopping it, and leaving again carries on from the
 * progress made. Pagination under the rail: a counter, up to 5 dots (the open
 * one fills up until the next step) and, under them, a hint while it runs
 * slower. If the marketplace holds more than we show, a last panel links to
 * the rest.
 * Phones: every panel as a swipe row of full cards; the same timer scrolls
 * the row on, and the same pager (counter, dots, hint) follows the swipe and
 * jumps to a card when tapped. Touching the row slows it like hovering does.
 *
 * Products come from the server (app/(client)/page.js) so they are in the
 * first HTML; the browser only fetches them if that failed.
 */
import {
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import Image from "@/components/ui/AppImage";
import {
  FaArrowRight,
  FaHandSparkles,
  FaTruckFast,
  FaHourglassHalf,
} from "react-icons/fa6";
import useTranslate from "@/Contexts/useTranslation";
import { mainContext } from "@/Contexts/mainContext";
import { getAll as getProducts } from "@/services/porducts/products.service";
import { normalizeProduct } from "@/services/normalizers/productNormalizer";
import "@/styles/components/marketplace-showcase.css";
import MainTitle from "@/components/ui/MainTitle";
import Host from "@/components/cast/Host";

const SHOWCASE_LIMIT = 12; // keep in step with app/(client)/page.js
const ROTATE_MS = 4500; // one step; double while hovered / focused
const WINDOW = 5; // panels and dots shown at once
const CALM_MS = 5000; // phones: normal speed again this long after a touch
const GLIDE_MS = 1100; // phones: how long the row takes to glide to a card
// gentle at both ends, without the "stuck, then jumps" feel of a cubic
const easeInOut = (k) => -(Math.cos(Math.PI * k) - 1) / 2;
// phones: how far into the glide the next card takes over (its details
// start rising, the old card's fade) — so text and motion move together
const HANDOFF = 0.4;
const NAME_MAX = 44; // phones: about a line and a half on a card; the page has the rest

/** shortens at a word boundary and adds "…" */
const clip = (text, max = NAME_MAX) => {
  if (!text || text.length <= max) return text;
  const cut = text.slice(0, max);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,.\-–—]+$/, "")}…`;
};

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

function Panel({ product, index, active, next, out, onActivate, s, locale }) {
  const name = pick(product, locale);
  const category = pick(
    { translations: product.categoryTranslations, name: product.categoryName },
    locale,
  );
  const sale = Number(product.sale) || 0;
  const stock = Number(product.stock) || 0;
  const unit = finalPrice(product);
  const image = product.images?.[0];
  const number = String(index + 1).padStart(2, "0");

  return (
    <Link
      href={`/marketplace/${product.id}`}
      className={`mkt-panel${active ? " is-active" : ""}${next ? " is-next" : ""}${out ? " is-out" : ""}${stock <= 0 ? " is-sold" : ""}`}
      aria-hidden={out || undefined}
      tabIndex={out ? -1 : undefined}
      style={{ "--i": index }}
      onMouseEnter={onActivate}
      onFocus={onActivate}
      aria-label={`${name} — ${fmt(unit)} ${s.currency}`}
    >
      <div className="mkt-panel-media">
        {image && (
          <Image
            src={image}
            alt={name}
            fill
            sizes="(max-width: 768px) 80vw, (max-width: 1200px) 50vw, 640px"
          />
        )}
      </div>
      <span className="mkt-panel-shade" aria-hidden="true" />

      {/* open panel */}
      <div className="mkt-panel-top">
        {category && (
          <span className="mkt-chip">
            {product.categoryIcon && (
              <span aria-hidden="true">{product.categoryIcon}</span>
            )}
            {category}
          </span>
        )}
        {/* stock warnings sit opposite the category */}
        {stock <= 0 ? (
          <span className="mkt-flag is-sold">{s.soldOut}</span>
        ) : stock < 5 ? (
          <span className="mkt-stock">{s.lowStock(stock)}</span>
        ) : null}
      </div>

      <div className="mkt-panel-body">
        <span className="mkt-no" aria-hidden="true">
          {number}
        </span>
        {/* desktop has the room for the whole name; phones get it shortened */}
        <h3 className="mkt-panel-name" title={name}>
          <span className="mkt-name-full">{name}</span>
          <span className="mkt-name-short">{clip(name)}</span>
        </h3>
        <div className="mkt-panel-foot">
          <span className="mkt-price">
            <strong>{fmt(unit)}</strong>
            <small>{s.currency}</small>
            {sale > 0 && <s>{fmt(product.price)}</s>}
          </span>
          {/* the discount sits with the prices it explains */}
          {sale > 0 && <span className="mkt-off">{s.off(sale)}</span>}
          <span className="mkt-go" aria-hidden="true">
            <FaArrowRight />
          </span>
        </div>
      </div>
    </Link>
  );
}

const DESKTOP_QUERY = "(min-width: 769px)";
const subscribeDesktop = (cb) => {
  const mq = window.matchMedia(DESKTOP_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
/** a clock for handlers and timers (never read during render) */
const clock = () => performance.now();
const stepFor = (isSlow) => (isSlow ? ROTATE_MS * 2 : ROTATE_MS);

export default function MarketplaceShowcase({ initialProducts, initialTotal }) {
  const { locale } = useContext(mainContext);
  const t = useTranslate();
  const s = t.sectionsTitles.marketplace_showcase;

  const isDesktop = useSyncExternalStore(
    subscribeDesktop,
    () => window.matchMedia(DESKTOP_QUERY).matches,
    () => true,
  );

  const [fetched, setFetched] = useState(null);
  const [active, setActive] = useState(0);
  const [slow, setSlow] = useState(false); // pointing at the rail: double time
  const [running, setRunning] = useState(false);
  // the step in progress: where it started (0..1) and how long a full step
  // takes at the current speed. A speed change keeps the progress made.
  const [seg, setSeg] = useState({ id: 0, from: 0, ms: ROTATE_MS });
  const segRef = useRef({ start: 0, from: 0, ms: ROTATE_MS });
  const slowRef = useRef(false);
  const touchRef = useRef(false);
  const calmRef = useRef(null); // phones: back to normal speed after a touch
  const autoScrollRef = useRef(0);
  const glideRef = useRef(0);
  const railRef = useRef(null);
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

  const shown = products.slice(0, SHOWCASE_LIMIT);
  const n = shown.length;
  const current = Math.min(active, Math.max(0, n - 1));

  const beginStep = (from, ms) => {
    segRef.current = { start: clock(), from, ms };
    setSeg((x) => ({ id: x.id + 1, from, ms }));
  };

  /**
   * phones: glide card i to the start of the swipe row; onHandoff runs once,
   * part-way through the glide (or at once if there is nothing to move)
   */
  const scrollToCard = (i, onHandoff) => {
    const rail = railRef.current;
    const card = rail?.children[i];
    let handed = false;
    const handoff = () => {
      if (handed) return;
      handed = true;
      onHandoff?.();
    };
    if (!rail || !card) return handoff();
    const rtl = getComputedStyle(rail).direction === "rtl";
    const r = rail.getBoundingClientRect();
    const c = card.getBoundingClientRect();
    const delta = rtl ? c.right - (r.right - 15) : c.left - (r.left + 15);
    if (Math.abs(delta) < 1) return handoff();
    // our own eased glide instead of the browser's quick "smooth" jump;
    // snapping is off while it runs so it does not fight the glide
    cancelAnimationFrame(glideRef.current);
    const from = rail.scrollLeft;
    const t0 = clock();
    autoScrollRef.current = t0;
    rail.style.scrollSnapType = "none";
    const tick = () => {
      const k = Math.min(1, (clock() - t0) / GLIDE_MS);
      rail.scrollLeft = from + delta * easeInOut(k);
      autoScrollRef.current = clock();
      if (k >= HANDOFF) handoff();
      if (k < 1) glideRef.current = requestAnimationFrame(tick);
      else rail.style.scrollSnapType = "";
    };
    glideRef.current = requestAnimationFrame(tick);
  };

  const activate = (i) => {
    setActive(i);
    beginStep(0, stepFor(slowRef.current));
  };
  const goTo = (i, { scroll = false } = {}) => {
    if (scroll && !isDesktop) scrollToCard(i, () => activate(i));
    else activate(i);
  };

  const setSpeed = (nextSlow) => {
    if (slowRef.current === nextSlow) return;
    slowRef.current = nextSlow;
    setSlow(nextSlow);
    const r = segRef.current;
    const done = Math.min(0.99, r.from + (clock() - r.start) / r.ms);
    beginStep(done, stepFor(nextSlow));
  };

  // Run only while the rail is on screen and the tab is visible, and not
  // for reduced motion. Coming back starts the step over.
  useEffect(() => {
    const rail = railRef.current;
    if (!rail || n < 2) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let onScreen = false;
    let was = false;
    const update = () => {
      const now = onScreen && !document.hidden && !still.matches;
      if (now === was) return;
      was = now;
      setRunning(now);
      if (now) {
        const ms = stepFor(slowRef.current);
        segRef.current = { start: clock(), from: 0, ms };
        setSeg((x) => ({ id: x.id + 1, from: 0, ms }));
      }
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting;
        update();
      },
      { threshold: 0.35 },
    );
    io.observe(rail);
    document.addEventListener("visibilitychange", update);
    still.addEventListener("change", update);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
      still.removeEventListener("change", update);
    };
  }, [n]);

  // the step timer: whatever is left of the step, at the current speed
  useEffect(() => {
    if (!running || n < 2) return;
    const id = setTimeout(
      () => {
        // a finger on the swipe row: let it be, try again next step
        if (touchRef.current) {
          beginStep(0, stepFor(slowRef.current));
          return;
        }
        const next = (current + 1) % n;
        const take = () => {
          setActive(next);
          beginStep(0, stepFor(slowRef.current));
        };
        if (isDesktop) take();
        else scrollToCard(next, take);
      },
      (1 - seg.from) * seg.ms,
    );
    return () => clearTimeout(id);
  }, [running, n, seg, current, isDesktop]);

  // Phones have no hover: touching the row (or the dots) is the "looking"
  // that slows it down, and it speeds up again a few seconds after the
  // last touch.
  const onTouchStart = () => {
    touchRef.current = true;
    // a finger takes over from an auto glide
    cancelAnimationFrame(glideRef.current);
    if (railRef.current) railRef.current.style.scrollSnapType = "";
    clearTimeout(calmRef.current);
    setSpeed(true);
  };
  const onTouchEnd = () => {
    touchRef.current = false;
    clearTimeout(calmRef.current);
    calmRef.current = setTimeout(() => setSpeed(false), CALM_MS);
  };
  useEffect(
    () => () => {
      clearTimeout(calmRef.current);
      cancelAnimationFrame(glideRef.current);
    },
    [],
  );

  // phones: the card the visitor swiped to becomes the current one
  const onRailScroll = () => {
    if (isDesktop || clock() - autoScrollRef.current < 120) return;
    const rail = railRef.current;
    if (!rail) return;
    const rtl = getComputedStyle(rail).direction === "rtl";
    const r = rail.getBoundingClientRect();
    let best = current;
    let bestDist = Infinity;
    Array.from(rail.children).forEach((card, i) => {
      if (i >= n) return;
      const c = card.getBoundingClientRect();
      const dist = Math.abs(rtl ? c.right - r.right : c.left - r.left);
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    });
    if (best !== current) goTo(best);
  };

  if (!n) return null;

  // the half-open panel follows the open one; at the end of the row it is
  // the one before it instead (never wraps round to the first)
  const halfOpen = current === n - 1 ? current - 1 : current + 1;
  // at most WINDOW panels (and dots) at once: the open one, 2 before, 2 after
  const start = Math.max(0, Math.min(current - 2, n - WINDOW));
  const end = Math.min(n, start + WINDOW);
  const inWindow = (i) => i >= start && i < end;

  const count = Math.max(Number(total) || 0, shown.length);
  const extra = count - shown.length;
  const pad = (x) => String(x).padStart(2, "0");

  return (
    <section className="mkt-showcase" aria-labelledby="mkt-heading">
      {/* the same section title as the other home sections */}
      <div className="title-holder container">
        <MainTitle as="h2" id="mkt-heading" eyebrow={t.sectionsTitles?.eyebrows?.marketplace}>
          {s.eyebrow}
        </MainTitle>
        <Host spot="marketplace" className="home-host" />
      </div>

      <div className="container mkt-head">
        <div className="mkt-intro">
          <h3 className="mkt-title">{s.title}</h3>
          <p className="mkt-sub">{s.subtitle}</p>
        </div>

        <div className="mkt-aside">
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
      </div>

      <div
        ref={railRef}
        className="mkt-rail"
        data-count={n}
        onMouseEnter={() => isDesktop && setSpeed(true)}
        onMouseLeave={() => isDesktop && setSpeed(false)}
        onFocus={() => isDesktop && setSpeed(true)}
        onBlur={(e) => {
          if (isDesktop && !e.currentTarget.contains(e.relatedTarget))
            setSpeed(false);
        }}
        onScroll={onRailScroll}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        onTouchCancel={onTouchEnd}
      >
        {shown.map((product, i) => (
          <Panel
            key={product.id}
            product={product}
            index={i}
            active={i === current}
            next={n > 2 && i === halfOpen}
            out={isDesktop && !inWindow(i)}
            onActivate={() => isDesktop && i !== current && goTo(i)}
            s={s}
            locale={locale}
          />
        ))}
        {extra > 0 && (
          <Link href="/marketplace" className="mkt-panel mkt-panel--more">
            <strong>+{extra}</strong>
            <span>{s.morePieces}</span>
            <span className="mkt-go" aria-hidden="true">
              <FaArrowRight />
            </span>
          </Link>
        )}
      </div>

      {n > 1 && (
        <div
          className={`container mkt-pager${slow ? " is-slow" : ""}${running ? "" : " is-paused"}`}
          onMouseEnter={() => isDesktop && setSpeed(true)}
          onMouseLeave={() => isDesktop && setSpeed(false)}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
          onTouchCancel={onTouchEnd}
        >
          <div className="mkt-pager-row">
            <span className="mkt-counter" aria-live="polite">
              <strong>{pad(current + 1)}</strong>
              <span>/ {pad(n)}</span>
            </span>

            <div className="mkt-dots" aria-label={s.pagerLabel}>
              {shown.map((product, i) =>
                inWindow(i) ? (
                  <button
                    key={product.id}
                    type="button"
                    className={`mkt-dot${i === current ? " is-on" : ""}${
                      (i === start && start > 0) || (i === end - 1 && end < n)
                        ? " is-edge"
                        : ""
                    }`}
                    aria-label={s.goTo(i + 1)}
                    aria-current={i === current ? "true" : undefined}
                    onClick={() => goTo(i, { scroll: true })}
                  >
                    {i === current && (
                      // fills up until the next piece opens; a speed change
                      // carries on from where it got to
                      <span
                        key={seg.id}
                        className="mkt-dot-fill"
                        style={{
                          animationDuration: `${seg.ms}ms`,
                          animationDelay: `${-seg.from * seg.ms}ms`,
                        }}
                      />
                    )}
                  </button>
                ) : null,
              )}
            </div>
          </div>

          <span className="mkt-pager-hint" aria-hidden={!slow}>
            <FaHourglassHalf aria-hidden="true" />
            {s.slowHint}
          </span>
        </div>
      )}
    </section>
  );
}
