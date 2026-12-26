"use client";
import "@/styles/components/credits.css";
import { useContext } from "react";
import Link from "next/link";
import CreditCoin from "@/components/credits/CreditCoin";
import { useAuth } from "@/Contexts/AuthContext";
import { mainContext } from "@/Contexts/mainContext";
import useTranslate from "@/Contexts/useTranslation";
import { creditsText, formatCredits } from "@/utils/credits";

/** "My credits … 320", the way to /credits from the account menus. */
export default function CreditsLink({ onClick }) {
  const { creditsBalance } = useAuth();
  const { locale } = useContext(mainContext);
  const { title } = useTranslate().credits;

  return (
    <Link
      href="/credits"
      className="clink"
      onClick={onClick}
      aria-label={`${title}: ${creditsText(creditsBalance, locale)}`}
    >
      <CreditCoin size={34} />
      <span>{title}</span>
      <strong>{formatCredits(creditsBalance)}</strong>
    </Link>
  );
}
