"use client";
import { useEffect, useRef, useState } from "react";

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Rolls from the number on screen to the new `value` (jumps with reduced motion). */
export default function useRollingNumber(value, duration = 600) {
  const target = Number(value) || 0;
  const [shown, setShown] = useState(target);
  const shownRef = useRef(target);

  useEffect(() => {
    const from = shownRef.current;
    if (from === target) return undefined;
    let start = null;
    let frame = requestAnimationFrame(function tick(now) {
      start ??= now;
      const p = still() ? 1 : Math.min(1, (now - start) / duration);
      const next = p === 1 ? target : from + (target - from) * (1 - (1 - p) ** 3);
      shownRef.current = next;
      setShown(next);
      if (p < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);

  return shown;
}
