"use client";
import "@/styles/components/credits-widget.css";
import React, { useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FaArrowRight, FaArrowLeft } from "react-icons/fa6";
import Image from "@/components/ui/AppImage";
import CoinIcon from "@/components/credits/CoinIcon";
import { useAuth } from "@/Contexts/AuthContext";
import { mainContext } from "@/Contexts/mainContext";
import useTranslate from "@/Contexts/useTranslation";
import { creditsText, formatCredits, wholeCredits } from "@/utils/credits";

// The widget only appears on a few browsing pages. Everywhere else (dashboard,
// support, legal pages, login, cart, the game itself…) it stays out of the way.
const WIDGET_SECTIONS = ["/marketplace", "/places", "/discover"];

const showsWidgetOn = (pathname) =>
  pathname === "/" ||
  pathname === "/games" ||
  WIDGET_SECTIONS.some(
    (base) => pathname === base || pathname.startsWith(`${base}/`),
  );

/** The badge itself: the coin over the edge of a sunny pill, Qolla behind it. */
function Badge({ className, children, ...props }) {
  const { locale } = useContext(mainContext);
  const Arrow = locale === "AR" ? FaArrowLeft : FaArrowRight;
  return (
    <Link className={`credits-widget ${className}`} {...props}>
      {/* she looks over the edge when the badge is pointed at, or the balance moves */}
      <span className="cw-peek" aria-hidden="true">
        <Image src="/brand/cast/qolla/happy.svg" alt="" width={66} height={71} />
      </span>
      <span className="cw-sky" aria-hidden="true" />
      <span className="cw-coin" aria-hidden="true">
        <CoinIcon />
        <i />
        <i />
        <i />
      </span>
      <span className="cw-text">{children}</span>
      <span className="cw-go" aria-hidden="true">
        <Arrow />
      </span>
    </Link>
  );
}

/**
 * Credits badge, fixed in the bottom left corner (the scroll-to-top button has
 * the right one), on the pages listed above. Shows the balance and links to
 * /credits, or, for guests and empty balances, a call-to-action to start playing.
 */
export default function CreditsWidget() {
  const { user, creditsBalance, loading } = useAuth();
  const pathname = usePathname() || "";
  const { locale } = useContext(mainContext);
  const t = useTranslate();
  const w = t.creditsWidget || {};

  const balance = wholeCredits(creditsBalance);
  const hasCredits = Boolean(user) && balance > 0;

  // Count up/down to the new balance and "bump" when it changes
  const [shown, setShown] = useState(balance);
  const [bump, setBump] = useState(false);
  const shownRef = useRef(balance);

  useEffect(() => {
    const from = shownRef.current;
    const to = balance;
    if (from === to) return undefined;

    const bumpTimer = setTimeout(() => setBump(false), 1600);

    const start = performance.now();
    const duration = 700;
    let frame;
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = from + (to - from) * eased;
      shownRef.current = progress === 1 ? to : value;
      setShown(progress === 1 ? to : value);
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

  if (!visible) return null;

  if (hasCredits) {
    return (
      <Badge
        href="/credits"
        className={`has-credits ${bump ? "bump" : ""}`}
        title={t.credits.title}
        aria-label={`${w.label}: ${creditsText(balance, locale)}`}
      >
        <small className="cw-label">{w.label}</small>
        <strong className="cw-value" style={{ "--chars": formatCredits(balance).length }}>
          {formatCredits(shown)}
        </strong>
      </Badge>
    );
  }

  return (
    <Badge href="/games" className="cta" title={w.title}>
      <strong className="cw-cta-title">{user ? w.ctaZero : w.ctaGuest}</strong>
      <small className="cw-label">{w.ctaSub}</small>
    </Badge>
  );
}
