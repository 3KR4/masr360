"use client";
import "@/styles/components/credits.css";
import { useContext } from "react";
import CreditCoin from "@/components/credits/CreditCoin";
import { useAuth } from "@/Contexts/AuthContext";
import { mainContext } from "@/Contexts/mainContext";
import useTranslate from "@/Contexts/useTranslation";
import useCreditSettings from "@/hooks/client/useCreditSettings";
import { creditsText, getRedeemPlan } from "@/utils/credits";

/**
 * A quiet reminder that credits can pay for this: "You have 320 credits… take
 * up to 35% off". `total` is the amount they would go toward. Renders nothing
 * for guests, balances under 1% of it, or while paying with credits is paused.
 */
export default function CreditsNudge({ total, className = "" }) {
  const { creditsBalance } = useAuth();
  const { locale } = useContext(mainContext);
  const t = useTranslate();
  const { settings } = useCreditSettings({ enabled: creditsBalance > 0 });
  const { maxPercent } = getRedeemPlan({ balance: creditsBalance, total, settings });

  if (maxPercent < 1) return null;
  const [before, share, after] = t.credits.nudge(creditsText(creditsBalance, locale), maxPercent);

  return (
    <p className={`cnudge ${className}`.trim()}>
      <CreditCoin size={36} />
      <span>
        {before}
        <bdi>{share}</bdi>
        {after}
      </span>
    </p>
  );
}
