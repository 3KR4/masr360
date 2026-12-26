"use client";
import "@/styles/components/quest-roadmap.css";
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  FaCamera,
  FaListCheck,
  FaFlag,
  FaTrophy,
  FaCheck,
  FaXmark,
  FaHourglassHalf,
  FaLightbulb,
  FaLocationArrow,
  FaBolt,
  FaLock,
} from "react-icons/fa6";
import CoinIcon from "@/components/credits/CoinIcon";
import { formatCredits } from "@/utils/credits";
import useTranslate from "@/Contexts/useTranslation";
import { MAX_TRIES, getTryKey, getTryLabel, getTryPhrase } from "@/utils/gameTries";

const fmt = (str = "", vars = {}) =>
  String(str).replace(/\{(\w+)\}/g, (_, key) => (vars[key] ?? `{${key}}`));

/**
 * A stop's state from the player's run:
 *  correct | failed | pending (photo in review) | trying (attempted, not solved yet)
 *  | next (first unplayed stop) | open (not played yet)
 */
const getStopState = (p) => {
  if (!p) return null;
  if (p.status === "correct" || p.status === "failed") return p.status;
  if (p.status && p.status !== "in progress") return "pending";
  if (p.attempts > 0) return "trying";
  return p.isNext ? "next" : "open";
};

const STATE_ICONS = {
  correct: <FaCheck />,
  failed: <FaXmark />,
  pending: <FaHourglassHalf />,
  trying: <FaBolt />,
  next: <FaLocationArrow />,
  open: <FaLock />,
};

// useLayoutEffect on the client, useEffect on the server (no warning)
const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

/**
 * Stages drawn as a winding road: Start flag -> stops -> Finish trophy.
 * The SVG road is computed from the real on-screen position of each stop,
 * so it follows the layout at any width / card height.
 * `progress` (optional, one entry per stage: status, attempts, earned,
 * hintUsed, isNext) marks each stop with the player's result.
 */
export default function QuestRoadmap({ stages = [], progress = null }) {
  const t = useTranslate();
  const g = t.games;

  const wrapRef = useRef(null);
  const pointRefs = useRef([]); // [start, ...stops, finish]
  const [road, setRoad] = useState({ d: "", width: 0, height: 0 });
  const [visible, setVisible] = useState(false);

  const measure = useCallback(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const box = wrap.getBoundingClientRect();
    const points = pointRefs.current
      .slice(0, stages.length + 2)
      .filter(Boolean)
      .map((el) => {
        const r = el.getBoundingClientRect();
        return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2 };
      });
    if (points.length < 2) return;

    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i += 1) {
      const a = points[i - 1];
      const b = points[i];
      const bend = (b.y - a.y) * 0.55;
      d += ` C ${a.x} ${a.y + bend}, ${b.x} ${b.y - bend}, ${b.x} ${b.y}`;
    }
    setRoad({ d, width: box.width, height: box.height });
  }, [stages.length]);

  useIsoLayoutEffect(() => {
    measure();
    const wrap = wrapRef.current;
    if (!wrap || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(() => measure());
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [measure, stages.length]);

  // Reveal (road draws itself, stops pop in) when scrolled into view
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    io.observe(wrap);
    return () => io.disconnect();
  }, []);

  const setPoint = (i) => (el) => {
    pointRefs.current[i] = el;
  };

  return (
    <div
      ref={wrapRef}
      className={`quest-roadmap ${visible ? "is-visible" : ""} ${progress ? "has-progress" : ""}`}
      style={{ "--qr-count": stages.length }}
    >
      {/* The road */}
      {road.d ? (
        <svg
          className="qr-road"
          width={road.width}
          height={road.height}
          viewBox={`0 0 ${road.width} ${road.height}`}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="qr-road-glow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f9ac26" />
              <stop offset="55%" stopColor="#ef6326" />
              <stop offset="100%" stopColor="#f9ac26" />
            </linearGradient>
          </defs>
          <path className="qr-road-shadow" d={road.d} />
          <path className="qr-road-edge" d={road.d} stroke="url(#qr-road-glow)" pathLength="1" />
          <path className="qr-road-base" d={road.d} />
          <path className="qr-road-dash" d={road.d} />
          <circle className="qr-traveler" r="7">
            <animateMotion dur={`${Math.max(6, stages.length * 2.5)}s`} repeatCount="indefinite" path={road.d} />
          </circle>
        </svg>
      ) : null}

      {/* Start */}
      <div className="qr-terminal start">
        <span className="qr-terminal-pin" ref={setPoint(0)}>
          <FaFlag />
        </span>
        <span className="qr-terminal-label">{g.start_here}</span>
      </div>

      {/* Stops */}
      <ol className="qr-stops">
        {stages.map((st, idx) => {
          const isPhoto = st.type === "photo";
          const credits = Number(st.credits) || 0;
          const side = idx % 2 === 0 ? "left" : "right";
          const run = progress?.[idx] || null;
          const state = getStopState(run);
          const played = state === "correct" || state === "failed" || state === "pending" || state === "trying";
          const stateLabel = state ? g[`stop_${state}`] : "";

          return (
            <li
              key={st.index ?? idx}
              className={`qr-stop ${side} ${state ? `st-${state}` : ""}`}
              style={{ "--qr-delay": `${0.15 + idx * 0.12}s` }}
            >
              <div className="qr-node-wrap">
                <span className={`qr-node ${isPhoto ? "photo" : "choose"}`} ref={setPoint(idx + 1)}>
                  <span className="qr-node-num">{String(idx + 1).padStart(2, "0")}</span>
                  <span className="qr-node-type">{isPhoto ? <FaCamera /> : <FaListCheck />}</span>
                  {state ? (
                    <span className="qr-node-state" aria-hidden="true">
                      {STATE_ICONS[state]}
                    </span>
                  ) : null}
                </span>
              </div>

              <article className={`qr-card ${isPhoto ? "photo" : "choose"}`}>
                {/* Type tab sticking out of the card's top edge */}
                <span className="qr-tab">
                  {isPhoto ? <FaCamera /> : <FaListCheck />}
                  {/* full label on wide screens, a short one when the card is narrow */}
                  <span className="qr-tab-full">{isPhoto ? g.photo_type : g.choose_type}</span>
                  <span className="qr-tab-short">
                    {isPhoto ? g.photo_type_short : g.choose_type_short}
                  </span>
                </span>

                <div className="qr-card-body">
                  {/* The stage label; stages without one fall back to their question */}
                  <h4 className="qr-question">{st.label || st.question || `${g.stage} ${idx + 1}`}</h4>
                  <span className="qr-credits">
                    {played ? (
                      <>
                        {formatCredits(run.earned)}
                        <small>/{formatCredits(credits)}</small>
                      </>
                    ) : (
                      formatCredits(credits)
                    )}{" "}
                    <CoinIcon />
                  </span>
                </div>

                {/* Status footer only once the stage has been played */}
                {played ? (
                  <div className="qr-run">
                    <span className={`qr-state ${state}`}>
                      {STATE_ICONS[state]} {stateLabel}
                    </span>
                    {played ? (
                      <>
                        {/* Which try it was solved / sent on, or which try is next */}
                        {state === "correct" ? (
                          <span className={`try-chip try-${getTryKey(run.attempts)}`}>
                            {getTryPhrase(g, "from", run.attempts)}
                          </span>
                        ) : state === "pending" ? (
                          // Photo still in review: not decided yet, so name the try it's on
                          <span className={`try-chip try-${getTryKey(run.attempts)}`}>
                            {getTryPhrase(g, "this", run.attempts)}
                          </span>
                        ) : state === "trying" && run.attempts < MAX_TRIES ? (
                          <span className={`try-chip try-${getTryKey(run.attempts + 1)}`}>
                            {fmt(g.try_next, { try: getTryLabel(g, run.attempts + 1) })}
                          </span>
                        ) : null}
                        {run.hintUsed ? (
                          <span className="qr-stat">
                            <FaLightbulb /> {g.stop_hint_used}
                          </span>
                        ) : null}
                      </>
                    ) : null}
                  </div>
                ) : null}
              </article>
            </li>
          );
        })}
      </ol>

      {/* Finish */}
      <div className="qr-terminal finish">
        <span className="qr-terminal-pin" ref={setPoint(stages.length + 1)}>
          <FaTrophy />
        </span>
        <span className="qr-terminal-label">{g.finish_line}</span>
      </div>
    </div>
  );
}
