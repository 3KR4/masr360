"use client";
import "@/styles/components/quests-hero.css";
import React, { useContext } from "react";
import Image from "@/components/ui/AppImage";
import Host from "@/components/cast/Host";
import Link from "next/link";
import { FaCompass, FaCamera, FaBolt } from "react-icons/fa6";
import CoinIcon from "@/components/credits/CoinIcon";
import useTranslate from "@/Contexts/useTranslation";
import { useAuth } from "@/Contexts/AuthContext";
import { mainContext } from "@/Contexts/mainContext";
import { creditsUnit, formatCredits } from "@/utils/credits";

const ARTIFACTS = [
  { src: "/ankh.webp", className: "qh-artifact ankh" },
  { src: "/khonfsa.webp", className: "qh-artifact scarab" },
  { src: encodeURI("/eye of hours.webp"), className: "qh-artifact eye" },
];

/** Games hub hero: "Egypt Landmarks & Heritage Quests". */
export default function QuestsHero({ totalCount = 0, loading = false, gridId = "quests-grid" }) {
  const t = useTranslate();
  const g = t.games;
  const { user, creditsBalance } = useAuth();
  const { locale } = useContext(mainContext);

  const stats = [
    {
      icon: <FaCompass />,
      value: loading ? "—" : totalCount,
      label: g.hub_quests,
    },
    {
      icon: <FaCamera />,
      value: g.hub_stage_types_value,
      label: g.hub_stage_types,
    },
    {
      icon: <FaBolt />,
      value: "100%",
      label: g.hub_first_try,
    },
  ];

  return (
    <section className="quests-hero">
      {/* Decorative background */}
      <div className="qh-bg" aria-hidden="true">
        <span className="qh-sun" />
        <span className="qh-pattern" />
        <span className="qh-dunes" />
        {Array.from({ length: 10 }, (_, i) => (
          <span key={i} className={`qh-spark s${i + 1}`} />
        ))}
      </div>

      {/* Copy */}
      <div className="qh-content">
        <span className="qh-eyebrow">
          <span className="qh-live-dot" />
          {g.hub_eyebrow}
        </span>

        <h2 className="qh-title">
          {g.hub_title} <span className="qh-highlight">{g.hub_title_highlight}</span>
        </h2>

        <p className="qh-desc">{g.hub_desc}</p>

        <div className="qh-stats">
          {stats.map((stat) => (
            <div className="qh-stat" key={stat.label}>
              <span className="qh-stat-icon">{stat.icon}</span>
              <span className="qh-stat-text">
                <strong>{stat.value}</strong>
                <small>{stat.label}</small>
              </span>
            </div>
          ))}
        </div>

        <div className="qh-actions">
          <a href={`#${gridId}`} className="main-button qh-primary back-light-animation">
            <FaCompass /> {g.hub_explore}
          </a>
          {user ? (
            <Link href="/credits" className="qh-balance" title={t.credits.title}>
              <CoinIcon /> {formatCredits(creditsBalance)}{" "}
              <small>{creditsUnit(creditsBalance, locale)}</small>
            </Link>
          ) : (
            <Link href="/register?redirect=/games" className="qh-ghost">
              {g.hub_sign_in}
            </Link>
          )}
        </div>
      </div>

      {/* Medallion */}
      <div className="qh-visual">
        <div className="qh-medallion" aria-hidden="true">
          <span className="qh-rays" />
          <span className="qh-ring outer" />
          <span className="qh-ring inner" />
          <span className="qh-orbit o1">
            <span className="qh-orbit-coin">
              <CoinIcon />
            </span>
          </span>
          <span className="qh-orbit o2">
            <span className="qh-orbit-coin">
              <CoinIcon />
            </span>
          </span>
          <span className="qh-orbit o3">
            <span className="qh-orbit-coin">
              <CoinIcon />
            </span>
          </span>
          <span className="qh-core" />
        </div>
        <Host spot="quests" />

        {ARTIFACTS.map((artifact) => (
          <Image
            key={artifact.src}
            src={artifact.src}
            alt=""
            width={120}
            height={120}
            className={artifact.className}
          />
        ))}
      </div>
    </section>
  );
}
