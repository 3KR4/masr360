"use client";
import "@/styles/pages/credits.css";
import { useCallback, useContext, useRef } from "react";
import Link from "next/link";
import {
  FaCirclePause,
  FaRotateLeft,
  FaStore,
  FaTrophy,
} from "react-icons/fa6";
import Host from "@/components/cast/Host";
import CoinIcon from "@/components/credits/CoinIcon";
import MainTitle from "@/components/ui/MainTitle";
import CreditsHistory from "@/components/credits/CreditsHistory";
import { useAuth } from "@/Contexts/AuthContext";
import { mainContext } from "@/Contexts/mainContext";
import useTranslate from "@/Contexts/useTranslation";
import useCreditSettings from "@/hooks/client/useCreditSettings";
import useRequireAuth from "@/hooks/client/useRequireAuth";
import useRollingNumber from "@/hooks/client/useRollingNumber";
import { formatRate, formatWorth } from "@/components/orders/orderHelpers";
import { canRedeem, creditsUnit, formatCredits, wholeCredits } from "@/utils/credits";

function Wallet() {
  const { creditsBalance, ready } = useAuth();
  const { locale } = useContext(mainContext);
  const t = useTranslate();
  const p = t.credits.page;
  const { settings, loading } = useCreditSettings();
  const shown = useRollingNumber(creditsBalance, 900);
  const balance = useRef(null);
  const hasCredits = wholeCredits(creditsBalance) > 0;
  const paysOrders = canRedeem(settings);
  const canShop = hasCredits && (paysOrders || !settings);

  const facts = [
    { Icon: FaTrophy, title: p.earnTitle, text: p.earnText },
    settings &&
      (paysOrders
        ? {
            Icon: CoinIcon,
            title: p.rateTitle(formatRate(settings, locale)),
            text:
              settings.maxRedeemPercent >= 100 ? p.capAll : p.capSome(settings.maxRedeemPercent),
          }
        : { Icon: FaCirclePause, title: p.pausedTitle, text: p.pausedText }),
    { Icon: FaRotateLeft, title: p.refundTitle, text: p.refundText },
  ].filter(Boolean);

  return (
    <section className="wallet">
      <div className="wallet-card" style={{ "--chars": formatCredits(creditsBalance).length }}>
        {ready && (
          <Host
            key={hasCredits ? "full" : "empty"}
            spot={hasCredits ? "wallet" : "emptyWallet"}
            options={{ to: balance }}
            className="wallet-qolla"
          />
        )}
        <h2>{p.balance}</h2>
        <p className={`wallet-balance ${ready ? "" : "is-loading"}`}>
          <CoinIcon />
          <strong ref={balance}>{formatCredits(shown)}</strong> <span>{creditsUnit(creditsBalance, locale)}</span>
        </p>
        {/* keeps its line while the rate loads, so nothing jumps */}
        <p className="wallet-worth">
          {hasCredits && paysOrders
            ? p.worth(formatWorth(creditsBalance, settings, locale))
            : "\u00a0"}
        </p>
        <div className="wallet-actions">
          {canShop && (
            <Link href="/marketplace" className="wallet-btn is-solid">
              <FaStore aria-hidden="true" /> {p.shop}
            </Link>
          )}
          <Link href="/games" className={`wallet-btn ${canShop ? "" : "is-solid"}`}>
            <FaTrophy aria-hidden="true" /> {hasCredits ? p.earn : p.start}
          </Link>
        </div>
      </div>

      <div className="wallet-how">
        <h2>{p.howTitle}</h2>
        <ul>
          {facts.map(({ Icon, title, text }) => (
            <li key={title}>
              <Icon aria-hidden="true" />
              <div>
                <strong>{title}</strong>
                <p>{text}</p>
              </div>
            </li>
          ))}
          {loading && <li className="is-loading" aria-hidden="true" />}
        </ul>
      </div>
    </section>
  );
}

export default function CreditsClient() {
  // Account-only page: guests go to login and come back here afterwards
  useRequireAuth({ page: true });
  const { isAuthenticated, updateCreditsBalance } = useAuth();
  const t = useTranslate();

  // the history carries the balance too: keep the rest of the site in step
  const syncBalance = useCallback(
    ({ balance }) => updateCreditsBalance(balance),
    [updateCreditsBalance],
  );

  return (
    <div className="credits-page">
      <div className="title-holder pages container">
        <MainTitle as="h1">{t.credits.title}</MainTitle>
        <p className="sub-title">{t.credits.page.subtitle}</p>
      </div>
      <div className="container">
        <Wallet />
        {isAuthenticated && <CreditsHistory onLoaded={syncBalance} />}
      </div>
    </div>
  );
}
