"use client";
/**
 * Shared building blocks for the single "details" pages
 * (places, Masr nights, events, marketplace products). Styles: styles/pages/place-details.css,
 * everything scoped under the .place-page root.
 */
import { useState, useEffect, useRef, useCallback } from "react";
import Image from "@/components/ui/AppImage";
import Link from "next/link";
import Navigations from "@/components/Navigations";
import CardItem from "@/components/CardItem";
import {
  FaLocationDot,
  FaMapLocationDot,
  FaRegCopy,
  FaCheck,
  FaShareNodes,
  FaHeart,
  FaRegHeart,
  FaImages,
  FaArrowUpRightFromSquare,
  FaChevronLeft,
  FaChevronRight,
  FaXmark,
  FaCompass,
  FaExpand,
  FaArrowRight,
  FaHandPointer,
} from "react-icons/fa6";

/* ---------------------------------------------------------------- helpers */

export const pickName = (obj, locale) =>
  obj?.translations?.[locale]?.name ||
  obj?.translations?.[String(locale).toLowerCase()]?.name ||
  obj?.name ||
  "";

export const pickDesc = (obj, locale) =>
  obj?.translations?.[locale]?.desc || obj?.description || obj?.desc || "";

/** imgs can be ["url"], [{url}] or already-normalized `images` */
export const extractImageList = (obj) => {
  const src = Array.isArray(obj?.images) && obj.images.length ? obj.images : obj?.imgs;
  return Array.isArray(src)
    ? src.map((img) => (typeof img === "string" ? img : img?.url)).filter(Boolean)
    : [];
};

export const govOf = (obj) =>
  obj?.governorate && typeof obj.governorate === "object" ? obj.governorate : null;

export const govIdOf = (obj) => {
  const g = govOf(obj);
  return (
    obj?.governorateId ||
    g?._id ||
    g?.id ||
    (typeof obj?.governorate === "string" ? obj.governorate : "") ||
    ""
  );
};

export const getMapsUrl = (obj, name, gov) => {
  const direct =
    (typeof obj?.location === "string" ? obj.location : obj?.location?.link) ||
    obj?.googleMapsLink ||
    obj?.locationLink;
  if (typeof direct === "string" && direct.trim()) return direct.trim();
  const q = [name, gov].filter(Boolean).join(" ");
  return q
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`
    : "https://maps.google.com";
};

export const getMapIframe = (obj, name, gov) =>
  obj?.location?.iFrame ||
  obj?.locationIframe ||
  (name
    ? `https://maps.google.com/maps?q=${encodeURIComponent(
        `${name} ${gov}`.trim()
      )}&t=&z=14&ie=UTF8&iwloc=&output=embed`
    : "");

export const copyText = async (text) => {
  if (navigator?.clipboard?.writeText) return navigator.clipboard.writeText(text);
  const ta = document.createElement("textarea");
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  document.execCommand("copy");
  document.body.removeChild(ta);
};

/** Web Share on phones, copy-the-link everywhere else. */
export const useShare = (title, notify, copiedMsg) =>
  useCallback(async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (err) {
        if (err?.name === "AbortError") return;
      }
    }
    try {
      await copyText(url);
      notify?.({ type: "success", message: copiedMsg });
    } catch (err) {
      console.error(err);
    }
  }, [title, notify, copiedMsg]);

/* ---------------------------------------------------------------- hooks */

/** Measures the site header so the hero offset and sticky bars line up. */
export function useHeaderOffset(pageRef, dep) {
  useEffect(() => {
    const root = document.documentElement;
    let ro;
    let raf;
    let onResize;
    const measure = () => {
      const header = document.querySelector("header");
      if (!header) {
        raf = requestAnimationFrame(measure);
        return;
      }
      const set = () => {
        const bottom = header.offsetTop + header.offsetHeight;
        pageRef.current?.style.setProperty("--pp-header-h", `${bottom}px`);
        // keep the site-wide --sticky-shift in step if nothing set it yet
        if (!root.style.getPropertyValue("--header-h")) {
          root.style.setProperty("--header-h", `${header.offsetHeight}px`);
        }
      };
      set();
      ro = new ResizeObserver(set);
      ro.observe(header);
      onResize = set;
      window.addEventListener("resize", onResize);
    };
    measure();
    return () => {
      cancelAnimationFrame(raf);
      if (onResize) window.removeEventListener("resize", onResize);
      ro?.disconnect();
    };
  }, [pageRef, dep]);
}

/** Highlights the tab of the section in view. */
export function useScrollSpy(tabs, ready) {
  const [active, setActive] = useState(tabs[0]?.id || "overview");
  useEffect(() => {
    if (!ready) return;
    const sections = tabs.map((tab) => document.getElementById(`pp-${tab.id}`)).filter(Boolean);
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id.replace("pp-", ""));
      },
      { rootMargin: "-35% 0px -55% 0px" }
    );
    sections.forEach((s) => io.observe(s));
    // near the top nothing crosses the spy band yet: keep the first tab lit
    const onScroll = () => {
      if (window.scrollY < 250) setActive(tabs[0]?.id || "overview");
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [tabs, ready]);

  const goTo = (id) => {
    setActive(id);
    document.getElementById(`pp-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  return [active, goTo];
}

/* ---------------------------------------------------------------- lightbox */

export function Lightbox({ images, index, onClose, onChange, title, p }) {
  const touch = useRef(null);
  const total = images.length;
  const go = useCallback(
    (dir) => onChange((index + dir + total) % total),
    [index, total, onChange]
  );

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      const rtl = document.documentElement.dir === "rtl";
      if (e.key === "ArrowRight") go(rtl ? -1 : 1);
      if (e.key === "ArrowLeft") go(rtl ? 1 : -1);
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [go, onClose]);

  const onTouchStart = (e) => {
    touch.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e) => {
    if (touch.current == null) return;
    const dx = e.changedTouches[0].clientX - touch.current;
    touch.current = null;
    if (Math.abs(dx) < 45) return;
    const rtl = document.documentElement.dir === "rtl";
    go((dx < 0) !== rtl ? 1 : -1);
  };

  return (
    <div className="pp-lightbox" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div className="pp-lb-top" onClick={(e) => e.stopPropagation()}>
        <span className="pp-lb-count">
          {index + 1} / {total}
        </span>
        <span className="pp-lb-title">{title}</span>
        <button type="button" className="pp-lb-close" onClick={onClose} aria-label={p.close}>
          <FaXmark />
        </button>
      </div>

      <div
        className="pp-lb-stage"
        onClick={(e) => e.stopPropagation()}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {total > 1 && (
          <button type="button" className="pp-lb-nav prev" onClick={() => go(-1)} aria-label={p.prev}>
            <FaChevronLeft />
          </button>
        )}
        <div className="pp-lb-img" key={index}>
          <Image src={images[index]} alt={`${title} ${index + 1}`} fill sizes="100vw" />
        </div>
        {total > 1 && (
          <button type="button" className="pp-lb-nav next" onClick={() => go(1)} aria-label={p.next}>
            <FaChevronRight />
          </button>
        )}
      </div>

      {total > 1 && (
        <div className="pp-lb-thumbs" onClick={(e) => e.stopPropagation()}>
          {images.map((img, i) => (
            <button
              type="button"
              key={i}
              className={i === index ? "active" : ""}
              onClick={() => onChange(i)}
              aria-label={`${i + 1}`}
            >
              <Image src={img} alt="" fill sizes="80px" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- skeleton / empty */

export function DetailsSkeleton() {
  return (
    <div className="place-page is-loading" aria-busy="true">
      <div className="pp-hero container">
        <div className="pp-hero-media pp-shimmer" />
      </div>
      <div className="pp-layout container">
        <div className="pp-main">
          <div className="pp-card">
            <div className="pp-line pp-shimmer w-30" />
            <div className="pp-line pp-shimmer w-60 tall" />
            <div className="pp-line pp-shimmer" />
            <div className="pp-line pp-shimmer" />
            <div className="pp-line pp-shimmer w-80" />
          </div>
        </div>
        <aside className="pp-aside">
          <div className="pp-card pp-shimmer-card pp-shimmer" />
        </aside>
      </div>
    </div>
  );
}

export function DetailsEmpty({ pageRef, title, desc, backHref, backLabel, icon: Icon = FaMapLocationDot }) {
  return (
    <div className="place-page" ref={pageRef}>
      <div className="pp-empty container">
        <span className="pp-empty-icon">
          <Icon />
        </span>
        <h2>{title}</h2>
        <p>{desc}</p>
        <Link href={backHref} className="main-button">
          <FaCompass /> {backLabel}
        </Link>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- hero */

/**
 * chips: [{ icon, label, href? }]
 * pill: node shown in the glass pill (price, rating, date...)
 * favorite: { on, busy, onToggle, labelOn, labelOff } | null
 */
export function DetailsHero({
  images,
  title,
  breadcrumb,
  chips = [],
  pill,
  primary,
  favorite,
  onShare,
  onOpenGallery,
  paused = false,
  p,
}) {
  const heroImages = images.slice(0, 5);
  const [heroIdx, setHeroIdx] = useState(0);

  useEffect(() => {
    if (heroImages.length < 2 || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setTimeout(() => setHeroIdx((i) => (i + 1) % heroImages.length), 6000);
    return () => clearTimeout(id);
  }, [heroIdx, heroImages.length, paused]);

  return (
    <section className="pp-hero container">
      <div className="pp-hero-media">
        {heroImages.length > 0 ? (
          heroImages.map((img, i) => (
            <div
              key={img + i}
              className={`pp-hero-slide ${i === heroIdx ? "active" : ""}`}
              aria-hidden={i !== heroIdx}
            >
              <Image
                src={img}
                alt={i === 0 ? title : ""}
                fill
                priority={i === 0}
                sizes="(max-width: 992px) 100vw, 1400px"
              />
            </div>
          ))
        ) : (
          <div className="pp-hero-fallback" />
        )}
        <div className="pp-hero-shade" aria-hidden="true" />

        {images.length > 0 && (
          <button
            type="button"
            className="pp-hero-gallery-btn"
            onClick={() => onOpenGallery(heroIdx)}
          >
            <FaImages />
            <span>{images.length}</span>
            <span className="pp-hide-sm">{p.photos}</span>
          </button>
        )}

        <div className="pp-hero-content">
          <Navigations items={breadcrumb} container="no" />

          {chips.length > 0 && (
            <div className="pp-chips">
              {chips.map((chip, i) => {
                const Icon = chip.icon;
                const inner = (
                  <>
                    {Icon ? <Icon /> : chip.emoji ? <span aria-hidden="true">{chip.emoji}</span> : null}{" "}
                    {chip.label}
                  </>
                );
                return chip.href ? (
                  <Link key={i} href={chip.href} className="pp-chip">
                    {inner}
                  </Link>
                ) : (
                  <span key={i} className={`pp-chip ${chip.className || ""}`}>
                    {inner}
                  </span>
                );
              })}
            </div>
          )}

          <h1 className="pp-title">{title}</h1>

          <div className="pp-hero-bottom">
            {pill ? <div className="pp-price-pill">{pill}</div> : null}

            <div className="pp-hero-actions">
              {primary &&
                (primary.href ? (
                  <a
                    href={primary.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="main-button pp-btn-primary"
                  >
                    {primary.icon}
                    <span>{primary.label}</span>
                  </a>
                ) : (
                  <button type="button" className="main-button pp-btn-primary" onClick={primary.onClick}>
                    {primary.icon}
                    <span>{primary.label}</span>
                  </button>
                ))}
              {favorite && (
                <button
                  type="button"
                  className={`pp-glass-btn ${favorite.on ? "is-on" : ""}`}
                  onClick={favorite.onToggle}
                  aria-pressed={favorite.on}
                  aria-label={favorite.on ? favorite.labelOn : favorite.labelOff}
                  title={favorite.on ? favorite.labelOn : favorite.labelOff}
                  disabled={favorite.busy}
                >
                  {favorite.on ? <FaHeart /> : <FaRegHeart />}
                </button>
              )}
              <button
                type="button"
                className="pp-glass-btn"
                onClick={onShare}
                aria-label={p.share}
                title={p.share}
              >
                <FaShareNodes />
              </button>
            </div>
          </div>
        </div>

        {heroImages.length > 1 && (
          <div className="pp-hero-thumbs" role="tablist">
            {heroImages.map((img, i) => (
              <button
                type="button"
                key={img + i}
                role="tab"
                aria-selected={i === heroIdx}
                aria-label={`${i + 1}`}
                className={i === heroIdx ? "active" : ""}
                onClick={() => setHeroIdx(i)}
              >
                <Image src={img} alt="" fill sizes="90px" />
                <span className="pp-thumb-progress" />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- tabs */

export function SectionTabs({ tabs, active, onPick, label }) {
  return (
    <nav className="pp-tabs container" aria-label={label}>
      <div className="pp-tabs-inner">
        {tabs.map((tab) => (
          <button
            type="button"
            key={tab.id}
            className={active === tab.id ? "active" : ""}
            onClick={() => onPick(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>
    </nav>
  );
}

/* ---------------------------------------------------------------- about */

/** facts: [{ icon, label, value }] */
export function AboutCard({ eyebrow, heading, mobileEyebrow, name, desc, facts = [], p }) {
  const [expanded, setExpanded] = useState(false);
  const [clampable, setClampable] = useState(false);
  const descRef = useRef(null);

  useEffect(() => {
    const el = descRef.current;
    if (!el) return;
    const check = () => setClampable(el.scrollHeight > el.clientHeight + 4);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, [desc]);

  return (
    <section id="pp-overview" className="pp-card pp-about">
      <div className="pp-about-head-desktop">
        <span className="pp-eyebrow">{eyebrow}</span>
        <h2 className="pp-h2">{heading}</h2>
      </div>
      {/* phones: the hero stays photo-first, so the name lives here */}
      <div className="pp-about-head-mobile">
        <span className="pp-eyebrow">{mobileEyebrow || heading}</span>
        <h2 className="pp-about-name">{name}</h2>
      </div>
      {desc && (
        <>
          <p ref={descRef} className={`pp-desc ${expanded ? "open" : ""}`}>
            {desc}
          </p>
          {(clampable || expanded) && (
            <button type="button" className="pp-link-btn" onClick={() => setExpanded((v) => !v)}>
              {expanded ? p.readLess : p.readMore}
            </button>
          )}
        </>
      )}

      {facts.length > 0 && (
        <ul className="pp-facts">
          {facts.map((fact, i) => {
            const Icon = fact.icon;
            return (
              <li key={i}>
                <span className="pp-fact-icon">
                  {Icon ? <Icon /> : <span aria-hidden="true">{fact.emoji}</span>}
                </span>
                <span>
                  <small>{fact.label}</small>
                  <strong>{fact.value}</strong>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/* ---------------------------------------------------------------- gallery */

export function GallerySection({ images, name, onOpen, p }) {
  if (!images.length) return null;
  const shown = images.slice(0, 5);
  const extra = images.length - shown.length;
  return (
    <section id="pp-photos" className="pp-section pp-gallery-wrap">
      <div className="pp-section-head">
        <div>
          <span className="pp-eyebrow">{p.photos}</span>
          <h2 className="pp-h2">{p.galleryTitle}</h2>
        </div>
        {images.length > 1 && (
          <button type="button" className="pp-btn-ghost sm" onClick={() => onOpen(0)}>
            <FaExpand />
            <span>{p.viewAll}</span>
          </button>
        )}
      </div>

      <div className={`pp-gallery count-${shown.length}`}>
        {images.map((img, i) => (
          <button
            type="button"
            key={img + i}
            className={`pp-tile ${i >= 5 ? "pp-tile-extra" : ""}`}
            onClick={() => onOpen(i)}
            aria-label={`${p.photos} ${i + 1}`}
            style={{ "--i": i }}
          >
            <Image
              src={img}
              alt={`${name} ${i + 1}`}
              fill
              sizes={i === 0 ? "(max-width: 768px) 85vw, 700px" : "(max-width: 768px) 85vw, 350px"}
            />
            {i === 4 && extra > 0 && <span className="pp-tile-more">+{extra}</span>}
            <span className="pp-tile-zoom">
              <FaExpand />
            </span>
          </button>
        ))}
      </div>
      {images.length > 1 && (
        <p className="pp-swipe-hint">
          <FaHandPointer /> {p.swipeHint}
        </p>
      )}
    </section>
  );
}

/* ---------------------------------------------------------------- location */

export function LocationSection({ name, gov, mapsUrl, iframeSrc, onShare, notify, p }) {
  const [mapActive, setMapActive] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await copyText(mapsUrl);
      setCopied(true);
      notify?.({ type: "success", message: p.locationCopied });
      setTimeout(() => setCopied(false), 2200);
    } catch (err) {
      console.error("Failed to copy link:", err);
    }
  };

  return (
    <section id="pp-location" className="pp-card pp-location">
      <div className="pp-section-head">
        <div className="pp-loc-title">
          <span className="pp-icon-badge">
            <FaMapLocationDot />
          </span>
          <div>
            <span className="pp-eyebrow">{p.location}</span>
            <h2 className="pp-h2">{p.locationTitle}</h2>
            {gov && <span className="pp-muted">{p.locationIn(gov)}</span>}
          </div>
        </div>
      </div>

      {iframeSrc && (
        <div className={`pp-map ${mapActive ? "is-active" : ""}`}>
          <iframe
            allowFullScreen=""
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            src={iframeSrc}
            title={name || "Location Map"}
          />
          {!mapActive && (
            <button type="button" className="pp-map-lock" onClick={() => setMapActive(true)}>
              <span>
                <FaHandPointer /> {p.tapMap}
              </span>
            </button>
          )}
        </div>
      )}

      <div className="pp-loc-actions">
        <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="main-button pp-btn-primary">
          <FaArrowUpRightFromSquare />
          <span>{p.openMaps}</span>
        </a>
        <button type="button" className={`pp-btn-ghost ${copied ? "is-done" : ""}`} onClick={handleCopy}>
          {copied ? <FaCheck /> : <FaRegCopy />}
          <span>{copied ? p.copied : p.copyLink}</span>
        </button>
        <button type="button" className="pp-btn-ghost" onClick={onShare}>
          <FaShareNodes />
          <span>{p.share}</span>
        </button>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- related */

/** a row shows up to 4 cards: "See all" only when there is more than that */
const RAIL_ROW = 4;

export function RelatedRail({ items, type, eyebrow, title, seeAllHref, p }) {
  if (!items?.length) return null;
  const showSeeAll = Boolean(seeAllHref) && items.length > RAIL_ROW;
  return (
    <section className="pp-more container">
      <div className="pp-section-head">
        <div>
          <span className="pp-eyebrow">{eyebrow}</span>
          <h2 className="pp-h2">{title}</h2>
        </div>
        {showSeeAll && (
          <Link href={seeAllHref} className="pp-btn-ghost sm">
            <span>{p.seeAll}</span>
            <FaArrowRight className="pp-flip-rtl" />
          </Link>
        )}
      </div>
      <div className="pp-more-track">
        {items.map((item) => (
          <CardItem key={item.id} item={item} type={type} />
        ))}
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- related fetch */

/** Loads up to 8 other items of the same governorate. */
export function useRelated(fetcher, listKey, govId, selfId, locale) {
  const [items, setItems] = useState([]);
  useEffect(() => {
    if (!govId) return;
    let cancelled = false;
    fetcher("", 1, 10, locale, "createdAt,desc", govId)
      .then((res) => {
        if (cancelled) return;
        setItems((res?.[listKey] || []).filter((x) => x.id !== selfId).slice(0, 8));
      })
      .catch(() => !cancelled && setItems([]));
    return () => {
      cancelled = true;
    };
    // fetcher is a stable module import
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [govId, selfId, locale, listKey]);
  return items;
}

export { FaLocationDot };
