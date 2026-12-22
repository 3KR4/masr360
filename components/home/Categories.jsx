"use client";
import React, { useContext, useRef, useEffect, useState } from "react";
import Image from "@/components/ui/AppImage";
import Link from "next/link";
import { FaArrowRight, FaArrowLeft, FaHourglassHalf } from "react-icons/fa6";
import { mainContext } from "@/Contexts/mainContext";
import { Swiper, SwiperSlide } from "swiper/react";

import "swiper/css";
// the pager (counter, windowed dots, slow hint) is the marketplace one
import "@/styles/components/marketplace-showcase.css";

import useTranslate from "@/Contexts/useTranslation";
import { getAll as getCategories } from "@/services/categories/categories.service";
import MainTitle from "@/components/ui/MainTitle";

const FALLBACK_CATEGORIES = [
  {
    _id: "6984eec0888f9d5d903f3a5a",
    name: "Religious",
    type: "place",
    icon: "🕌",
    translations: {
      EN: { name: "Religious" },
      AR: { name: "سياحة دينية" },
    },
  },
  {
    _id: "6984eec0888f9d5d903f3a56",
    name: "Ancient Egypt",
    type: "place",
    icon: "🏺",
    translations: {
      EN: { name: "Ancient Egypt" },
      AR: { name: "مصر القديمة" },
    },
  },
  {
    _id: "6984eec0888f9d5d903f3a57",
    name: "Beaches",
    type: "place",
    icon: "🏖️",
    translations: {
      EN: { name: "Beaches" },
      AR: { name: "الشواطئ" },
    },
  },
  {
    _id: "6984eec0888f9d5d903f3a5d",
    name: "Shopping",
    type: "place",
    icon: "🛍️",
    translations: {
      EN: { name: "Shopping" },
      AR: { name: "التسوق" },
    },
  },
  {
    _id: "6a7f5fe9869e39f77392685e",
    name: "Nature",
    type: "place",
    icon: "🌿",
    translations: {
      EN: { name: "Nature" },
      AR: { name: "طبيعة" },
    },
  },
  {
    _id: "6a7f67ae869e39f773926ab3",
    name: "Art & Culture",
    type: "place",
    icon: "🎨",
    translations: {
      EN: { name: "Art & Culture" },
      AR: { name: "الفنون والثقافة" },
    },
  },
];

const CATEGORY_IMAGES_MAP = {
  // By ID
  "6984eec0888f9d5d903f3a5a": "/categories/Religious.webp",
  "6984eec0888f9d5d903f3a56": "/categories/Ancient Egypt.webp",
  "6984eec0888f9d5d903f3a57": "/categories/beaches.jpg",
  "6984eec0888f9d5d903f3a5d": "/categories/Shopping.webp",
  "6a7f5fe9869e39f77392685e": "/categories/Nature.webp",
  "6a7f67ae869e39f773926ab3": "/categories/Museums.webp",

  // By Name (English lowercase)
  "religious": "/categories/Religious.webp",
  "ancient egypt": "/categories/Ancient Egypt.webp",
  "beaches": "/categories/beaches.jpg",
  "beach": "/categories/beaches.jpg",
  "shopping": "/categories/Shopping.webp",
  "nature": "/categories/Nature.webp",
  "art & culture": "/categories/Museums.webp",
  "art and culture": "/categories/Museums.webp",
  "museums": "/categories/Museums.webp",

  // By Arabic Name
  "سياحة دينية": "/categories/Religious.webp",
  "مصر القديمة": "/categories/Ancient Egypt.webp",
  "الشواطئ": "/categories/beaches.jpg",
  "شواطئ": "/categories/beaches.jpg",
  "التسوق": "/categories/Shopping.webp",
  "تسوق": "/categories/Shopping.webp",
  "طبيعة": "/categories/Nature.webp",
  "الفنون والثقافة": "/categories/Museums.webp",
  "فنون وثقافة": "/categories/Museums.webp",
};

// pager timing, same as the marketplace section
const ROTATE_MS = 4500; // one step; double while pointed at / touched
const WINDOW = 5; // dots shown at once
const CALM_MS = 5000; // after a touch, back to normal speed this long later
/** a clock for handlers and timers (never read during render) */
const clock = () => performance.now();
const stepFor = (isSlow) => (isSlow ? ROTATE_MS * 2 : ROTATE_MS);
const pad = (x) => String(x).padStart(2, "0");

const getCategoryImage = (cat) => {
  if (!cat) return "/categories/Nature.webp";
  const id = cat._id || cat.id;
  if (id && CATEGORY_IMAGES_MAP[id]) return CATEGORY_IMAGES_MAP[id];

  const enName = (cat.translations?.EN?.name || cat.translations?.en?.name || cat.name || "")
    .trim()
    .toLowerCase();
  if (CATEGORY_IMAGES_MAP[enName]) return CATEGORY_IMAGES_MAP[enName];

  const arName = (cat.translations?.AR?.name || cat.translations?.ar?.name || "")
    .trim();
  if (CATEGORY_IMAGES_MAP[arName]) return CATEGORY_IMAGES_MAP[arName];

  // Fallback checks by partial keyword
  if (enName.includes("beach")) return "/categories/beaches.jpg";
  if (enName.includes("egypt")) return "/categories/Ancient Egypt.webp";
  if (enName.includes("relig")) return "/categories/Religious.webp";
  if (enName.includes("shop")) return "/categories/Shopping.webp";
  if (enName.includes("nature")) return "/categories/Nature.webp";
  if (enName.includes("art") || enName.includes("culture") || enName.includes("museum")) {
    return "/categories/Museums.webp";
  }

  return "/categories/Nature.webp";
};

function Categories() {
  const t = useTranslate();

  const { screenSize, locale } = useContext(mainContext);
  const swiperRef = useRef(null);

  const [items, setItems] = useState(FALLBACK_CATEGORIES);

  useEffect(() => {
    let isMounted = true;

    const fetchCategories = async () => {
      try {
        const res = await getCategories({
          type: "place",
          lang: locale,
        });

        const rawCategories =
          Array.isArray(res.data?.data?.data)
            ? res.data.data.data
            : Array.isArray(res.data?.data)
              ? res.data.data
              : Array.isArray(res.data)
                ? res.data
                : [];

        const parentCategories = rawCategories.filter((cat) => !cat.parent);

        if (isMounted && parentCategories.length > 0) {
          setItems(parentCategories);
        }
      } catch (error) {
        console.error("Failed to fetch place categories for home swiper:", error);
      }
    };

    fetchCategories();

    return () => {
      isMounted = false;
    };
  }, [locale]);

  const [active, setActive] = useState(0);
  const [slow, setSlow] = useState(false);
  const [running, setRunning] = useState(false);
  // the step in progress: where it started (0..1) and how long a full step
  // takes at the current speed. A speed change keeps the progress made.
  const [seg, setSeg] = useState({ id: 0, from: 0, ms: ROTATE_MS });
  const segRef = useRef({ start: 0, from: 0, ms: ROTATE_MS });
  const slowRef = useRef(false);
  const touchRef = useRef(false);
  const calmRef = useRef(null);
  const sectionRef = useRef(null);
  const n = items.length;

  const beginStep = (from, ms) => {
    segRef.current = { start: clock(), from, ms };
    setSeg((x) => ({ id: x.id + 1, from, ms }));
  };
  const setSpeed = (nextSlow) => {
    if (slowRef.current === nextSlow) return;
    slowRef.current = nextSlow;
    setSlow(nextSlow);
    const r = segRef.current;
    const done = Math.min(0.99, r.from + (clock() - r.start) / r.ms);
    beginStep(done, stepFor(nextSlow));
  };

  // run only while the section is on screen and the tab is visible, and not
  // for reduced motion; coming back starts the step over
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || n < 2) return;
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
    io.observe(el);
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
        if (touchRef.current) {
          beginStep(0, stepFor(slowRef.current));
          return;
        }
        // the slide change restarts the step (onSlideChange)
        swiperRef.current?.swiper?.slideNext();
      },
      (1 - seg.from) * seg.ms,
    );
    return () => clearTimeout(id);
  }, [running, n, seg]);

  // touch has no hover: a finger on the row slows it, and it speeds up
  // again a few seconds after the last touch
  const onTouchStart = () => {
    touchRef.current = true;
    clearTimeout(calmRef.current);
    setSpeed(true);
  };
  const onTouchEnd = () => {
    touchRef.current = false;
    clearTimeout(calmRef.current);
    calmRef.current = setTimeout(() => setSpeed(false), CALM_MS);
  };
  useEffect(() => () => clearTimeout(calmRef.current), []);

  const current = Math.min(active, Math.max(0, n - 1));
  const start = Math.max(0, Math.min(current - 2, n - WINDOW));
  const end = Math.min(n, start + WINDOW);

  const getCategoryName = (cat) => {
    if (!cat) return "";
    if (locale === "AR") {
      return (
        cat.translations?.AR?.name ||
        cat.translations?.ar?.name ||
        cat.name ||
        ""
      );
    }
    return (
      cat.translations?.EN?.name ||
      cat.translations?.en?.name ||
      cat.name ||
      ""
    );
  };

  // Swiper needs ≥ 8 slides to loop with 3 centred cards + 2 peeking ones.
  // Repeat the list as needed; the bullets below still map to real categories.
  const MIN_LOOP_SLIDES = 10;
  const repeat = items.length ? Math.max(1, Math.ceil(MIN_LOOP_SLIDES / items.length)) : 1;
  const loopSlides = Array.from({ length: repeat }, (_, r) =>
    items.map((cat) => ({ cat, key: `${cat._id || cat.id}-${r}` })),
  ).flat();

  const goTo = (i) => {
    const sw = swiperRef.current?.swiper;
    if (sw) sw.slideToLoop(i);
  };

  return (
    <div className="categories" ref={sectionRef}>
      <div className="title-holder">
        <MainTitle as="h1" eyebrow={t.sectionsTitles?.eyebrows?.categories}>
          {t.sectionsTitles.categories.title}
        </MainTitle>
        <p className="sub-title">{t.sectionsTitles.categories.subtitle}</p>
      </div>

      <div
        className="categories-rail"
        onMouseEnter={() => setSpeed(true)}
        onMouseLeave={() => setSpeed(false)}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        onTouchCancel={onTouchEnd}
      >
        <Swiper
          key={`${locale}-${items.length}`}
          dir={locale === "AR" ? "rtl" : "ltr"}
          ref={swiperRef}
          centeredSlides
          loop={items.length > 1}
          speed={1100}
          grabCursor
          onSwiper={(sw) => setActive(sw.realIndex % Math.max(1, items.length))}
          onSlideChange={(sw) => {
            setActive(sw.realIndex % Math.max(1, items.length));
            beginStep(0, stepFor(slowRef.current));
          }}
          breakpoints={{
            // 3 main cards in the middle + a slice of one card at each screen edge
            0: { slidesPerView: 1.35, spaceBetween: 12 },
            650: { slidesPerView: 2.4, spaceBetween: 14 },
            1024: { slidesPerView: 3.5, spaceBetween: 18 },
            1600: { slidesPerView: 3.6, spaceBetween: 22 },
          }}
          className="categories-swiper"
        >
          {loopSlides.map(({ cat, key }) => {
            const catId = cat._id || cat.id;
            const catName = getCategoryName(cat);
            const imgSrc = getCategoryImage(cat);

            return (
              <SwiperSlide key={key}>
                <Link
                  href={`/places?category=${catId}&catLabel=${encodeURIComponent(catName)}`}
                  className="box"
                >
                  <Image
                    src={imgSrc}
                    alt={catName}
                    fill
                    sizes="(max-width: 768px) 80vw, (max-width: 1200px) 45vw, 30vw"
                  />
                  <span className="cat-arrow" aria-hidden="true">
                    {locale === "AR" ? <FaArrowLeft /> : <FaArrowRight />}
                  </span>
                  <div className="text-holder">
                    <h2 className="name">{catName}</h2>
                  </div>
                </Link>
              </SwiperSlide>
            );
          })}
        </Swiper>

      </div>

      {n > 1 && (
        <div
          className={`container mkt-pager${slow ? " is-slow" : ""}${running ? "" : " is-paused"}`}
          onMouseEnter={() => setSpeed(true)}
          onMouseLeave={() => setSpeed(false)}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
          onTouchCancel={onTouchEnd}
        >
          <div className="mkt-pager-row">
            <span className="mkt-counter" aria-live="polite">
              <strong>{pad(current + 1)}</strong>
              <span>/ {pad(n)}</span>
            </span>
            <div className="mkt-dots" role="tablist">
              {items.map((cat, i) =>
                i >= start && i < end ? (
                  <button
                    key={cat._id || cat.id || i}
                    type="button"
                    role="tab"
                    aria-selected={i === current}
                    aria-label={getCategoryName(cat)}
                    className={`mkt-dot${i === current ? " is-on" : ""}${
                      (i === start && start > 0) || (i === end - 1 && end < n)
                        ? " is-edge"
                        : ""
                    }`}
                    onClick={() => goTo(i)}
                  >
                    {i === current && (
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
            {t.sectionsTitles?.marketplace_showcase?.slowHint}
          </span>
        </div>
      )}
    </div>
  );
}

export default Categories;
