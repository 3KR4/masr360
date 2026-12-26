"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import CoinIcon from "@/components/credits/CoinIcon";
import { formatCredits } from "@/utils/credits";

const CONFETTI_COLORS = ["#ef6326", "#f9ac26", "#ffd27a", "#2bb3a6", "#fff1e6", "#d4501a"];

/** Credits that count toward their new value. */
export function AnimatedNumber({ value, from, duration = 900 }) {
  const target = Number(value) || 0;
  const start = from ?? target;
  const [shown, setShown] = useState(start);
  const shownRef = useRef(start);

  useEffect(() => {
    const begin = shownRef.current;
    if (begin === target) return undefined;
    const t0 = performance.now();
    let frame;
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const next = p === 1 ? target : begin + (target - begin) * eased;
      shownRef.current = next;
      setShown(next);
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);

  return <span className="gpl-num">{formatCredits(shown)}</span>;
}

/**
 * Screen-level effects: confetti bursts, flying coins, edge flashes.
 * All randomness happens in the trigger functions (event handlers), not in render.
 */
export function usePlayFx() {
  const [bursts, setBursts] = useState([]);
  const [flash, setFlash] = useState(null);
  const timers = useRef([]);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  const later = useCallback((fn, ms) => {
    timers.current.push(setTimeout(fn, ms));
  }, []);

  const spawn = useCallback((burst, life) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setBursts((prev) => [...prev, { ...burst, id }]);
    later(() => setBursts((prev) => prev.filter((b) => b.id !== id)), life);
  }, [later]);

  const confetti = useCallback(
    (count = 40, power = 1) => {
      const particles = Array.from({ length: count }, () => ({
        x: (Math.random() * 2 - 1) * 320 * power,
        y: -(140 + Math.random() * 280) * power,
        fall: 220 + Math.random() * 320,
        rot: Math.random() * 900 - 450,
        delay: Math.random() * 0.15,
        size: 6 + Math.random() * 8,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        round: Math.random() > 0.6,
      }));
      spawn({ type: "confetti", particles }, 2600);
    },
    [spawn],
  );

  const coins = useCallback(
    (amount, { count = 12, power = 1 } = {}) => {
      const particles = Array.from({ length: count }, () => ({
        x: (Math.random() * 2 - 1) * 170 * power,
        y: -(90 + Math.random() * 170) * power,
        delay: Math.random() * 0.25,
        // a full turn, ending near upright: upside down, the M reads as a W
        rot: (Math.random() < 0.5 ? -360 : 360) + Math.random() * 70 - 35,
        size: 24 + Math.random() * 20,
      }));
      spawn({ type: "coins", particles, amount }, 2000);
    },
    [spawn],
  );

  const flashScreen = useCallback((kind) => {
    const id = Date.now();
    setFlash({ kind, id });
    later(() => setFlash((current) => (current?.id === id ? null : current)), 800);
  }, [later]);

  const layer = (
    <div className="gpl-fx" aria-hidden="true">
      {flash ? <span key={flash.id} className={`gpl-flash ${flash.kind}`} /> : null}
      {bursts.map((burst) =>
        burst.type === "confetti" ? (
          <div className="gpl-burst" key={burst.id}>
            {burst.particles.map((p, i) => (
              <span
                key={i}
                className={`gpl-confetti ${p.round ? "round" : ""}`}
                style={{
                  "--x": `${p.x}px`,
                  "--y": `${p.y}px`,
                  "--fall": `${p.fall}px`,
                  "--rot": `${p.rot}deg`,
                  "--delay": `${p.delay}s`,
                  "--size": `${p.size}px`,
                  "--color": p.color,
                }}
              />
            ))}
          </div>
        ) : (
          <div className="gpl-burst" key={burst.id}>
            {burst.particles.map((p, i) => (
              <span
                key={i}
                className="gpl-coin-fly"
                style={{
                  "--x": `${p.x}px`,
                  "--y": `${p.y}px`,
                  "--rot": `${p.rot}deg`,
                  "--delay": `${p.delay}s`,
                  "--size": `${p.size}px`,
                }}
              >
                <CoinIcon />
              </span>
            ))}
            {burst.amount ? <span className="gpl-coin-amount">+{formatCredits(burst.amount)}</span> : null}
          </div>
        ),
      )}
    </div>
  );

  return { layer, confetti, coins, flash: flashScreen };
}
