"use client";
import "@/styles/components/credits.css";
import { useContext } from "react";
import { FaRotateLeft } from "react-icons/fa6";
import CreditCoin from "@/components/credits/CreditCoin";
import { mainContext } from "@/Contexts/mainContext";
import useTranslate from "@/Contexts/useTranslation";
import { creditsText } from "@/utils/credits";
import { formatMoney } from "./orderHelpers";

/**
 * One line about the credits in an order: how many were used, or that they went
 * back. `credits` comes from getOrderPricing(). `forCustomer` is the admin's
 * wording, about somebody else's order. Renders nothing if none were used.
 */
export default function OrderCredits({ credits, forCustomer = false }) {
  const { locale } = useContext(mainContext);
  const c = useTranslate().orders.credits;
  if (!(credits.used > 0)) return null;

  const amount = creditsText(credits.used, locale);
  if (credits.refunded) {
    return (
      <p className="order-credits is-refunded">
        <span className="order-credits__icon">
          <FaRotateLeft aria-hidden="true" />
        </span>
        <span>{forCustomer ? c.customerRefunded(amount) : c.refunded(amount)}</span>
      </p>
    );
  }
  return (
    <p className="order-credits">
      <CreditCoin size={28} />
      <span>{c.used(amount)}</span>
      <strong>-{formatMoney(credits.value, locale)}</strong>
    </p>
  );
}
