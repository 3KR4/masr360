"use client";
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { FaHeart } from "react-icons/fa6";

const DURATION_MS = 1700;

/**
 * Wrong-answer effect: the heart that was just lost leaves the lives row,
 * grows in the middle of the screen, cracks in two, then the broken heart
 * flies back into its slot. On the final miss (`fx.final`) the halves fall
 * away instead of returning, because the lives row is gone by then.
 *
 * `fx` = { id, rect: DOMRect of the heart slot | null, final: boolean }.
 * Sizes and distances come from the viewport at trigger time, so it fits any
 * screen. Rendered in a portal so a shaking (transformed) parent can't move it.
 */
export default function HeartBreakFx({ fx, onDone }) {
  // Safety net in case animationend never fires (tab hidden, etc.)
  useEffect(() => {
    if (!fx) return undefined;
    const timer = setTimeout(() => onDone?.(), DURATION_MS + 300);
    return () => clearTimeout(timer);
  }, [fx, onDone]);

  if (!fx || typeof document === "undefined") return null;

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const rect = fx.rect;

  // Start at the heart slot; without one, rise from the bottom centre
  const size = rect ? Math.max(18, Math.min(rect.width, rect.height)) : 28;
  const x = rect ? rect.left + rect.width / 2 : vw / 2;
  const y = rect ? rect.top + rect.height / 2 : vh - 60;

  // Big heart in the middle: about a third of the smaller screen side.
  // It is drawn at that big size and scaled *down* to the slot size, so the
  // icon stays sharp when it grows.
  const target = Math.max(110, Math.min(260, Math.min(vw, vh) * 0.36));

  const style = {
    left: `${x}px`,
    top: `${y}px`,
    width: `${target}px`,
    height: `${target}px`,
    fontSize: `${target}px`,
    "--hb-dx": `${vw / 2 - x}px`,
    "--hb-dy": `${vh / 2 - y}px`,
    "--hb-s0": size / target,
    "--hb-ms": `${DURATION_MS}ms`,
  };

  return createPortal(
    <div className="gpl-heartfx-layer" aria-hidden="true">
      <span className="gpl-heartfx-backdrop" key={`bd-${fx.id}`} />
      <div
        key={fx.id}
        className={`gpl-heartfx ${fx.final ? "final" : "return"}`}
        style={style}
        onAnimationEnd={(e) => {
          if (e.target === e.currentTarget) onDone?.();
        }}
      >
        <span className="gpl-heartfx-scale">
          <span className="gpl-heartfx-half left">
            <FaHeart />
          </span>
          <span className="gpl-heartfx-half right">
            <FaHeart />
          </span>
          <span className="gpl-heartfx-shards">
            <i />
            <i />
            <i />
            <i />
            <i />
          </span>
        </span>
      </div>
    </div>,
    document.body,
  );
}
