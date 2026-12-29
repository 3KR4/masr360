"use client";
/*
 * The crew, waiting inside the tomb.
 * Shown at the top of the games hub right after the visitor walks through the
 * tomb door (TombUnsealed). The four characters pop up, greet the visitor one
 * by one and send them to the first game. Visitors who already came in get a
 * short "welcome back" instead. Uses the site's own cast (components/cast).
 */
import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { FaRotateLeft, FaPlay, FaArrowDown } from "react-icons/fa6";
import useTranslate from "@/Contexts/useTranslation";
import Character from "@/components/cast/Character";
import "@/styles/components/cast-welcome.css";

const CREW = [
  { id: "hudhud", face: "proud" },
  { id: "bissa", face: "smug" },
  { id: "qolla", face: "happy" },
  { id: "guardian", face: "happy" },
];

// who says what, and with which move (moves: components/cast/live.js)
const FRESH = [
  { id: "hudhud", line: "hudhud", move: "announce", ms: 2600 },
  { id: "bissa", line: "bissa", move: "wave", ms: 2800 },
  { id: "qolla", line: "qolla", move: "cheer", ms: 2400 },
  { id: "guardian", line: "guardian", move: "cheer", ms: 2600, cta: true },
];
const BACK = [
  { id: "guardian", line: "backGuardian", move: "wave", ms: 2400, cta: true },
  { id: "hudhud", line: "backHudhud", move: "announce", ms: 2400 },
];

export default function CastWelcome({ play = false, fresh = false, firstGame, firstGameName, gridId, onReplay }) {
  const t = useTranslate();
  const w = t.sectionsTitles.cast_welcome;
  const refs = useRef({});
  const sectionRef = useRef(null);
  const [shown, setShown] = useState(false);
  const [ctaHot, setCtaHot] = useState(false);

  useEffect(() => {
    if (!play) return;
    let alive = true;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wait = (ms) => new Promise((r) => setTimeout(r, reduced ? Math.min(ms, 1800) : ms));
    (async () => {
      setShown(true);
      // right after walking in, make sure the crew is on screen
      const box = sectionRef.current?.getBoundingClientRect();
      if (fresh && box && box.bottom > window.innerHeight - 100) {
        window.scrollTo({ top: window.scrollY + box.top - 90, behavior: reduced ? "auto" : "smooth" });
      }
      await wait(1300);
      for (const s of fresh ? FRESH : BACK) {
        if (!alive) return;
        const r = refs.current[s.id];
        r?.play(s.move);
        r?.say(w.lines[s.line]);
        if (s.cta) {
          setCtaHot(true);
          document.querySelector(`#${gridId} .quest-list > :first-child`)?.classList.add("first-quest-glow");
        }
        await wait(s.ms);
      }
    })();
    return () => {
      alive = false;
    };
    // the greeting runs once each time it's asked to play
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [play, fresh]);

  const goToGames = () => document.getElementById(gridId)?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <section ref={sectionRef} className={`cast-welcome ${shown ? "is-shown" : ""}`} aria-label={w.ariaLabel}>
      <div className="cw-text">
        <span className="cw-tag">{fresh ? w.tag : w.tagBack}</span>
        <h2>{w.title}</h2>
        <p>{w.sub}</p>
        <div className="cw-actions">
          {firstGame ? (
            <Link
              href={`/games/preview/${firstGame.id}`}
              className={`main-button back-light-animation cw-cta ${ctaHot ? "hot" : ""}`}
            >
              <FaPlay /> {firstGameName ? w.tryGame.replace("{name}", firstGameName) : w.tryFirst}
            </Link>
          ) : (
            <button className={`main-button back-light-animation cw-cta ${ctaHot ? "hot" : ""}`} onClick={goToGames}>
              {w.seeGames} <FaArrowDown />
            </button>
          )}
          <button className="cw-replay" onClick={onReplay}>
            <FaRotateLeft /> {w.replayEntrance}
          </button>
        </div>
      </div>

      <div className="cw-crew">
        <div className="cw-floor" aria-hidden="true" />
        {CREW.map(({ id, face }, i) => (
          <div key={id} className={`cw-member ${id}`} style={{ "--i": i }}>
            <Character
              id={id}
              face={face}
              lines={t.cast.crew[id].lines}
              options={id === "hudhud" ? { banner: t.cast.crew.hudhud.banner } : undefined}
              ref={(r) => (refs.current[id] = r)}
              className="cw-char"
            />
            <span className="cw-name">{t.cast.names[id]}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
