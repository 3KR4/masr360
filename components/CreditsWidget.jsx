"use client";
import "@/styles/components/credits-widget.css";
import React, { useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FaCoins, FaArrowRight, FaArrowLeft } from "react-icons/fa6";
import { useAuth } from "@/Contexts/AuthContext";
import { mainContext } from "@/Contexts/mainContext";
import useTranslate from "@/Contexts/useTranslation";

// The widget only appears on a few browsing pages. Everywhere else (dashboard,
// support, legal pages, login, cart, the game itself…) it stays out of the way.
const WIDGET_SECTIONS = ["/marketplace", "/places", "/discover"];

const showsWidgetOn = (pathname) =>
  pathname === "/" ||
  pathname === "/games" ||
  WIDGET_SECTIONS.some(
    (base) => pathname === base || pathname.startsWith(`${base}/`),
  );

const formatCredits = (value) => {
  const n = Number(value) || 0;
  return Number.isInteger(n) ? n.toLocaleString() : n.toFixed(1);
};

/**
 * Credits badge, fixed bottom corner (under the scroll-to-top button), on the
 * pages listed above. Shows the balance, or a call-to-action to start playing
 * when the user is a guest or has no credits yet. Both link to the games page.
 * While it is on screen it sets <html data-credits-widget>, so the
 * scroll-to-top button stacks above it; otherwise the button drops into its spot.
 */
export default function CreditsWidget() {
  const { user, creditsBalance, loading } = useAuth();
  const pathname = usePathname() || "";
  const { locale } = useContext(mainContext);
  const t = useTranslate();
  const w = t.creditsWidget || {};

  const balance = Number(creditsBalance) || 0;
  const hasCredits = Boolean(user) && balance > 0;

  // Count up/down to the new balance and "bump" when it changes
  const [shown, setShown] = useState(balance);
  const [bump, setBump] = useState(false);
  const shownRef = useRef(balance);

  useEffect(() => {
    const from = shownRef.current;
    const to = balance;
    if (from === to) return undefined;

    const bumpTimer = setTimeout(() => setBump(false), 700);

    const start = performance.now();
    const duration = 700;
    let frame;
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = from + (to - from) * eased;
      shownRef.current = progress === 1 ? to : value;
      setShown(progress === 1 ? to : Math.round(value * 10) / 10);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame((now) => {
      setBump(true);
      tick(now);
    });

    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(bumpTimer);
    };
  }, [balance]);

  const normalizedPath = pathname.replace(/\/+$/, "") || "/";
  const visible =
    !loading &&
    showsWidgetOn(normalizedPath) &&
    // the "start playing" nudge is pointless while already on the games page
    (hasCredits || !normalizedPath.startsWith("/games"));

  useEffect(() => {
    const root = document.documentElement;
    if (visible) root.dataset.creditsWidget = "on";
    else delete root.dataset.creditsWidget;
    return () => {
      delete root.dataset.creditsWidget;
    };
  }, [visible]);

  if (!visible) return null;

  const Arrow = locale === "AR" ? FaArrowLeft : FaArrowRight;

  if (hasCredits) {
    return (
      <Link
        href="/games"
        className={`credits-widget has-credits ${bump ? "bump" : ""}`}
        title={w.title}
        aria-label={`${w.label}: ${formatCredits(balance)} ${w.unit}`}
      >
        <span className="cw-coin">
          <FaCoins />
        </span>
        <span className="cw-text">
          <small className="cw-label">{w.label}</small>
          <strong className="cw-value">
            {formatCredits(shown)} <span className="cw-unit">{w.unit}</span>
          </strong>
        </span>
      </Link>
    );
  }

  return (
    <Link href="/games" className="credits-widget cta" title={w.title}>
      <span className="cw-coin">
        <FaCoins />
      </span>
      <span className="cw-text">
        <strong className="cw-cta-title">{user ? w.ctaZero : w.ctaGuest}</strong>
        <small className="cw-cta-sub">
          {w.ctaSub} <Arrow />
        </small>
      </span>
    </Link>
  );
}
