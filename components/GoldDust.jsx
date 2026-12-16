"use client";
import React, { useMemo } from "react";
import "@/styles/components/gold-dust.css";

function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Roughly the density one screen used to show. The layer is fixed to the
// viewport, so a handful of particles fill it at every scroll position
// (previously up to 220 particles were spread over the whole page height).
// Phones hide the last ones (gold-dust.css).
const COUNT = 28;

/**
 * Floating gold dust over the whole site. Cheap by design: one fixed layer,
 * transform/opacity-only animations, the soft glow baked into each
 * particle's gradient (no filter / box-shadow), no measuring or listeners.
 */
function GoldDust({ particleCount = COUNT }) {
  const particles = useMemo(() => {
    const rand = mulberry32(0x9e3779b9);
    return Array.from({ length: particleCount }, (_, i) => {
      const style = {
        "--left": `${(rand() * 97 + 1.5).toFixed(1)}%`,
        "--size": `${(3 + rand() * 3.4).toFixed(1)}px`,
        "--opacity": (0.25 + rand() * 0.5).toFixed(2),
        // one trip across the screen: 14–26s
        "--duration": `${(14 + rand() * 12).toFixed(1)}s`,
        "--delay": `${(-rand() * 26).toFixed(1)}s`,
        "--drift-x": `${(rand() * 120 - 60).toFixed(1)}px`,
        "--scale": (0.7 + rand() * 0.6).toFixed(2),
      };
      return { id: i, style, isFalling: i % 3 === 0 };
    });
  }, [particleCount]);

  return (
    <div className="gold-dust" aria-hidden="true">
      {particles.map((p) => (
        <span
          key={p.id}
          className={`gold-dust__particle ${p.isFalling ? "gold-dust__particle--falling" : ""}`}
          style={p.style}
        />
      ))}
    </div>
  );
}

export default GoldDust;
