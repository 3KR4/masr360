"use client";
import "@/styles/components/quests-hero.css";
import React from "react";
import Image from "@/components/ui/AppImage";
import Link from "next/link";
import { FaCoins, FaTrophy, FaCompass, FaCamera, FaBolt } from "react-icons/fa6";
import useTranslate from "@/Contexts/useTranslation";
import { useAuth } from "@/Contexts/AuthContext";

const ARTIFACTS = [
  { src: "/ankh.webp", className: "qh-artifact ankh" },
  { src: "/khonfsa.webp", className: "qh-artifact scarab" },
  { src: encodeURI("/eye of hours.webp"), className: "qh-artifact eye" },
];

const formatCredits = (value) => {
  const n = Number(value) || 0;
  return Number.isInteger(n) ? n.toLocaleString() : n.toFixed(1);
};

/** Games hub hero: "Egypt Landmarks & Heritage Quests". */
export default function QuestsHero({ totalCount = 0, loading = false, gridId = "quests-grid" }) {
  const t = useTranslate();
  const g = t.games;
  const { user, creditsBalance } = useAuth();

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
            <span className="qh-balance">
              <FaCoins /> {formatCredits(creditsBalance)} <small>{g.credits}</small>
            </span>
          ) : (
            <Link href="/register?redirect=/games" className="qh-ghost">
              {g.hub_sign_in}
            </Link>
          )}
        </div>
      </div>

      {/* Medallion */}
      <div className="qh-visual" aria-hidden="true">
        <div className="qh-medallion">
          <span className="qh-rays" />
          <span className="qh-ring outer" />
          <span className="qh-ring inner" />
          <span className="qh-orbit o1">
            <span className="qh-orbit-coin">
              <FaCoins />
            </span>
          </span>
          <span className="qh-orbit o2">
            <span className="qh-orbit-coin">
              <FaCoins />
            </span>
          </span>
          <span className="qh-orbit o3">
            <span className="qh-orbit-coin">
              <FaCoins />
            </span>
          </span>
          <span className="qh-core">
            <FaTrophy />
          </span>
        </div>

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
