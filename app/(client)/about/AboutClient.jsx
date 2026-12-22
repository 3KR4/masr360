"use client";
import { useEffect, useRef } from "react";
import Image from "@/components/ui/AppImage";
import Navigations from "@/components/Navigations";
import BrandLogo from "@/components/brand/BrandLogo";
import "@/styles/pages/discover.css";
import "@/styles/pages/about.css";
import useTranslate from "@/Contexts/useTranslation";
import {
  FaBullseye,
  FaCheck,
  FaCoffee,
  FaCompass,
  FaEye,
  FaGamepad,
  FaGem,
  FaGift,
  FaHandshake,
  FaLandmark,
  FaLightbulb,
  FaMapMarkerAlt,
  FaMoon,
  FaPalette,
  FaQuoteLeft,
  FaRoute,
  FaSeedling,
  FaStore,
  FaTicketAlt,
  FaUnlock,
  FaUsers,
} from "react-icons/fa";
import MainTitle from "@/components/ui/MainTitle";

// icons follow the order of the items in lang/*.js (same order in both languages)
const ECO_ICONS = [FaCompass, FaMoon, FaStore, FaHandshake, FaGift];
const GAME_ICONS = [FaMapMarkerAlt, FaUnlock, FaLandmark, FaCoffee, FaRoute, FaTicketAlt];
const VALUE_ICONS = [FaGem, FaPalette, FaUsers, FaLightbulb, FaSeedling];

// governorate badges that orbit the falcon in the intro
const ORBIT_BADGES = ["cairo", "giza", "luxor", "aswan", "alexandria", "port-said"];

const pad = (n) => String(n).padStart(2, "0");

export default function AboutClient() {
  const t = useTranslate();
  const a = t.about;
  const rootRef = useRef(null);

  /* scroll reveals for this page: [data-ab] → .is-in when it enters the view */
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    root.classList.add("ab-armed");
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" },
    );
    root.querySelectorAll("[data-ab]").forEach((el) => io.observe(el));

    return () => {
      io.disconnect();
      root.classList.remove("ab-armed");
    };
  }, []);

  const keywords = a.values_keywords
    .split("•")
    .map((k) => k.trim())
    .filter(Boolean);

  return (
    <div className="about ab-page" ref={rootRef}>
      <div className="title-holder pages container">
        <span>{a.hero_tagline}</span>
        <MainTitle as="h1" eyebrow={t.sectionsTitles?.eyebrows?.about}>
          {a.hero_title}
        </MainTitle>
        <p className="sub-title">{a.hero_subtitle}</p>
      </div>

      <Navigations items={[{ name: a.nav.about, href: "" }]} container="main" />

      <div className="container ab-wrap">
        {/* ================= ABOUT / INTRO ================= */}
        <section className="ab-intro">
          <div className="ab-intro__copy" data-ab="side">
            <span className="ab-eyebrow">{a.about_title}</span>
            <p className="ab-intro__lead">
              {a.about_p1.main}
              <mark>{a.about_p1.highlight}</mark>
            </p>
            <p className="ab-intro__text">{a.about_p2}</p>
          </div>

          <div className="ab-orbit" data-ab="pop" aria-hidden="true">
            <span className="ab-orbit__glow" />
            <span className="ab-orbit__ring" />
            <span className="ab-orbit__ring ab-orbit__ring--inner" />
            <div className="ab-orbit__spin">
              {ORBIT_BADGES.map((key, i) => (
                <span
                  key={key}
                  className="ab-orbit__slot"
                  style={{ "--a": `${(360 / ORBIT_BADGES.length) * i}deg` }}
                >
                  <span className="ab-orbit__badge">
                    <Image
                      src={`/brand/badges/${key}.webp`}
                      alt=""
                      width={420}
                      height={500}
                      sizes="80px"
                    />
                  </span>
                </span>
              ))}
            </div>
            <div className="ab-orbit__falcon">
              <Image
                src="/brand/mascot/falcon.webp"
                alt=""
                width={900}
                height={1055}
                sizes="(max-width: 768px) 40vw, 220px"
              />
            </div>
            <span className="ab-orbit__deg">360°</span>
          </div>
        </section>

        {/* ================= ECOSYSTEM ================= */}
        <section className="ab-eco">
          <h3 className="ab-heading" data-ab>
            {a.ecosystem_title}
          </h3>
          <ul className="ab-eco__grid">
            {a.ecosystem.map((item, i) => {
              const Icon = ECO_ICONS[i % ECO_ICONS.length];
              return (
                <li
                  key={i}
                  className="ab-card ab-eco__card"
                  data-ab
                  style={{ "--d": `${i * 110}ms` }}
                >
                  <span className="ab-card__num">{pad(i + 1)}</span>
                  <span className="ab-icon">
                    <Icon />
                  </span>
                  <h4>{item.title}</h4>
                  <p>{item.text}</p>
                </li>
              );
            })}
          </ul>
        </section>

        {/* ================= NOT AN APP ================= */}
        <section className="ab-banner" data-ab="pop">
          <img className="ab-banner__sun" src="/brand/sun-cream.png" alt="" aria-hidden="true" />
          <FaQuoteLeft className="ab-banner__quote" aria-hidden="true" />
          <h4>{a.not_app_title}</h4>
          <p className="ab-banner__big">{a.not_app_highlight}</p>
          <p className="ab-banner__small">{a.not_app_text}</p>
        </section>

        {/* ================= MISSION & VISION ================= */}
        <section className="ab-mv">
          <article className="ab-card ab-mv__card" data-ab="side">
            <div className="ab-mv__head">
              <span className="ab-icon ab-icon--lg">
                <FaBullseye />
              </span>
              <h3>{a.mission_title}</h3>
            </div>
            <h5>{a.ecosystem_title}</h5>
            <ul className="ab-checklist">
              {a.ecosystem.map((item, i) => (
                <li key={i} style={{ "--d": `${300 + i * 90}ms` }}>
                  <span className="ab-checklist__tick">
                    <FaCheck />
                  </span>
                  <span>
                    <strong>{item.title}</strong> {item.text}
                  </span>
                </li>
              ))}
            </ul>
          </article>

          <article className="ab-card ab-mv__card ab-mv__card--vision" data-ab="side-end">
            <div className="ab-mv__head">
              <span className="ab-icon ab-icon--lg">
                <FaEye />
              </span>
              <h3>{a.vision_title}</h3>
            </div>
            <p className="ab-mv__vision">{a.vision_text}</p>
            <img className="ab-mv__sun" src="/brand/sun-brown.png" alt="" aria-hidden="true" />
          </article>
        </section>

        {/* ================= GAME CENTER ================= */}
        <section className="ab-game" data-ab>
          <div className="ab-game__head">
            <span className="ab-game__badge">
              <FaGamepad />
            </span>
            <h3>{a.game_title}</h3>
            <h5>{a.game_subtitle}</h5>
            <p>{a.game_intro}</p>
          </div>

          <ol className="ab-game__path" data-ab="path">
            {a.game_points.map((point, i) => {
              const Icon = GAME_ICONS[i % GAME_ICONS.length];
              return (
                <li key={i} style={{ "--d": `${400 + i * 160}ms` }}>
                  <span className="ab-game__node">
                    <Icon />
                    <b>{i + 1}</b>
                  </span>
                  <span className="ab-game__label">{point}</span>
                </li>
              );
            })}
          </ol>

          <div className="ab-game__note" data-ab>
            <h5>{a.game_note_title}</h5>
            <p className="ab-game__engine">{a.game_note_highlight}</p>
            <p className="ab-game__end">{a.game_note_end}</p>
          </div>
        </section>

        {/* ================= WHY M360 ================= */}
        <section className="ab-why">
          <h3 className="ab-heading" data-ab>
            {a.why_title}
          </h3>
          <div className="ab-why__grid">
            {a.why_text.map((p, i) => (
              <div
                key={i}
                className="ab-card ab-why__card"
                data-ab
                style={{ "--d": `${i * 140}ms` }}
              >
                <span className="ab-why__num">{pad(i + 1)}</span>
                <p>{p}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ================= VALUES ================= */}
        <section className="ab-values">
          <h3 className="ab-heading" data-ab>
            {a.values_title}
          </h3>

          <div className="ab-marquee" aria-label={a.values_keywords}>
            <div className="ab-marquee__track" aria-hidden="true">
              {[0, 1].map((copy) => (
                <div className="ab-marquee__group" key={copy}>
                  {[...keywords, ...keywords].map((k, i) => (
                    <span key={i}>
                      {k}
                      <i>✦</i>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>

          <ul className="ab-values__grid">
            {a.values.map((val, i) => {
              const Icon = VALUE_ICONS[i % VALUE_ICONS.length];
              return (
                <li
                  key={i}
                  className="ab-card ab-value"
                  data-ab="pop"
                  style={{ "--d": `${i * 110}ms` }}
                >
                  <span className="ab-value__icon">
                    <Icon />
                  </span>
                  <h4>{val.title}</h4>
                  <p>{val.text}</p>
                </li>
              );
            })}
          </ul>
        </section>

        {/* ================= CLOSING ================= */}
        <section className="ab-closing" data-ab>
          {/* Official lockup (same as the footer), theme-aware */}
          <h2 className="ab-closing__brand ab-closing__logo" dir="ltr">
            <BrandLogo variant="lockup" alt="M360" />
          </h2>
          <div className="ab-closing__lines">
            {a.closing.map((line, i) => (
              <p key={i} style={{ "--d": `${300 + i * 220}ms` }}>
                {line}
              </p>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
