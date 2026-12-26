"use client";
import "@/styles/components/quest-card.css";
import { useContext, useId } from "react";
import Link from "next/link";
import {
  FaArrowLeft,
  FaArrowRight,
  FaCamera,
  FaListCheck,
  FaLocationDot,
} from "react-icons/fa6";
import CreditCoin from "@/components/credits/CreditCoin";
import Image from "@/components/ui/AppImage";
import { mainContext } from "@/Contexts/mainContext";
import useTranslate from "@/Contexts/useTranslation";
import { creditsUnit, formatCredits } from "@/utils/credits";

const formatPrice = (value) => value.toLocaleString("en-US", { maximumFractionDigits: 2 });

/**
 * The road's line, in a box 10 wide per step and 40 high: a wave that turns at
 * every step. Stretch the box to any width and it still runs through them all.
 */
const getRoadPath = (count) => {
  const points = [
    [0, 20],
    ...Array.from({ length: count }, (_, i) => [i * 10 + 5, i % 2 ? 32 : 8]),
    [count * 10, 20],
  ];
  return points
    .slice(1)
    .map(([x, y], i) => {
      const [fromX, fromY] = points[i];
      const middle = (fromX + x) / 2;
      return `C${middle} ${fromY} ${middle} ${y} ${x} ${y}`;
    })
    .reduce((path, curve) => path + curve, "M0 20");
};

/** The way to the prize: one stop per step, a camera where a photo is needed. */
function Road({ stages }) {
  const inkId = useId();
  const count = stages.length;
  const path = getRoadPath(count);

  return (
    <div className="qc-way" style={{ "--n": count }} aria-hidden="true">
      <svg viewBox={`0 0 ${count * 10} 40`} preserveAspectRatio="none">
        <linearGradient id={inkId}>
          <stop offset="0" stopColor="var(--gold)" />
          <stop offset="1" stopColor="var(--main-color)" />
        </linearGradient>
        <path className="qc-way-bed" d={path} />
        <path className="qc-way-line" d={path} stroke={`url(#${inkId})`} />
      </svg>
      <div className="qc-stops">
        {stages.map(({ index, type }, i) => (
          <span
            key={index}
            className={`qc-stop ${type === "photo" ? "is-photo" : ""}`}
            style={{ "--i": i, "--along": `${Math.round((i / count) * 100)}%` }}
          >
            <span>{type === "photo" ? <FaCamera /> : <FaListCheck />}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/** One quest on the games page: its cover, its story, its price and the road to its credits. */
export default function QuestCard({ game }) {
  const { locale } = useContext(mainContext);
  const t = useTranslate();
  const g = t.games;
  const isArabic = locale === "AR";
  const currency = isArabic ? "ج.م" : "L.E";
  const { title, desc, image, placeName, stages, price, discount, totalCredits } = game;
  const toPay = price * (1 - discount / 100);

  return (
    <article className="quest-card">
      <div className="qc-body">
        <div className="qc-cover">
          <Image src={image} alt={title} fill sizes="(max-width: 1030px) 95vw, 760px" />
        </div>

        <div className="qc-copy">
          {placeName && (
            <p className="qc-place">
              <FaLocationDot /> {placeName}
            </p>
          )}
          {/* this link covers the whole card */}
          <h3>
            <Link href={`/games/preview/${game.id}`}>{title}</Link>
          </h3>
          {desc && <p className="qc-desc">{desc}</p>}
        </div>

        <div className="qc-road">
          <p className="qc-start">
            {stages.length > 0 && <strong>{g.card_steps(stages.length)}</strong>}
            <span>{game.expectedTime}</span>
          </p>
          {stages.length > 0 && <Road stages={stages} />}
          {totalCredits > 0 && (
            <>
              <span className="qc-coin">
                <CreditCoin size={66} />
              </span>
              <p className="qc-win">
                <span>{g.up_to}</span>
                <strong>
                  {formatCredits(totalCredits)} <small>{creditsUnit(totalCredits, locale)}</small>
                </strong>
              </p>
            </>
          )}
        </div>

        <div className="qc-buy">
          <p className="qc-price">
            {price > 0 && discount > 0 && (
              <span className="qc-was">
                <s>
                  {formatPrice(price)} {currency}
                </s>
                <span className="qc-off" dir="ltr">
                  -{discount}%
                </span>
              </span>
            )}
            <strong>
              {toPay > 0 ? (
                <>
                  {formatPrice(toPay)} <small>{currency}</small>
                </>
              ) : (
                g.card_free
              )}
            </strong>
          </p>
          <span className="main-button">
            {t.mainCard.startJourney} {isArabic ? <FaArrowLeft /> : <FaArrowRight />}
          </span>
        </div>
      </div>
    </article>
  );
}

/** The same card while its quest loads. */
export function QuestCardSkeleton() {
  return (
    <div className="quest-card is-loading" aria-hidden="true">
      <div className="qc-body">
        <span className="qc-cover" />
        <div className="qc-copy">
          <span />
          <span />
          <span />
          <span />
        </div>
        <span className="qc-road" />
        <span className="qc-buy" />
      </div>
    </div>
  );
}
