"use client";
import "@/styles/pages/checkout.css";
import { useContext } from "react";
import { FaMoneyBillWave, FaRotateLeft } from "react-icons/fa6";
import CoinIcon from "@/components/credits/CoinIcon";
import Image from "@/components/ui/AppImage";
import { mainContext } from "@/Contexts/mainContext";
import useTranslate from "@/Contexts/useTranslation";
import useRollingNumber from "@/hooks/client/useRollingNumber";
import { formatMoney, getProductName } from "@/components/orders/orderHelpers";
import { creditsText } from "@/utils/credits";

/**
 * The order as a paper receipt, in the checkout and on the confirmation page:
 * products, delivery, what credits take off, and what is left to pay.
 */
export default function OrderReceipt({ items, getTotalPrice, subtotal, shipping, plan }) {
  const { locale } = useContext(mainContext);
  const t = useTranslate();
  const c = t.credits.receipt;
  const due = useRollingNumber(plan.due);
  const pieces = items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  const usesCredits = plan.used > 0;
  const money = (value) => formatMoney(value, locale);

  return (
    <aside className="rcpt" aria-label={t.cart.orderSummary}>
      <h2 className="rcpt-title">
        {t.cart.orderSummary}
        <span>{t.orders.itemsCount(pieces)}</span>
      </h2>

      <ul className="rcpt-items">
        {items.map((item) => {
          const price = getTotalPrice(item);
          const before = item.price * item.quantity;
          return (
            <li key={item.id}>
              <span className="rcpt-photo">
                {item.images?.[0] && <Image src={item.images[0]} alt="" fill sizes="56px" />}
              </span>
              <div>
                <strong>{getProductName(item, locale)}</strong>
                <small>
                  {t.cart.quantityLabel} {item.quantity}
                </small>
              </div>
              <span className="rcpt-price">
                {item.sale > 0 && <s>{money(before)}</s>}
                {money(price)}
              </span>
            </li>
          );
        })}
      </ul>

      <div className="rcpt-cut" aria-hidden="true">
        <span />
      </div>

      <dl className="rcpt-rows">
        <div>
          <dt>{t.orders.subtotal}</dt>
          <dd>{money(subtotal)}</dd>
        </div>
        <div>
          <dt>{t.cart.shipping}</dt>
          <dd>{money(shipping)}</dd>
        </div>
        {usesCredits && (
          <div className="is-credits">
            <dt>
              <CoinIcon /> {creditsText(plan.used, locale)}
            </dt>
            <dd>-{money(plan.value)}</dd>
          </div>
        )}
      </dl>

      <div className="rcpt-due">
        <span>{c.youPay}</span>
        <div>
          {usesCredits && <s>{money(plan.total)}</s>}
          <strong>{money(due)}</strong>
        </div>
      </div>

      {usesCredits && (
        <div className="rcpt-split">
          <div className="rcpt-bar" aria-hidden="true">
            <span style={{ width: `${(plan.value / plan.total) * 100}%` }} />
          </div>
          <p>
            <span>
              <CoinIcon /> {c.withCredits}
            </span>
            {plan.due > 0 && (
              <span>
                <FaMoneyBillWave aria-hidden="true" /> {c.onDelivery}
              </span>
            )}
          </p>
          <p className="rcpt-safe">
            <FaRotateLeft aria-hidden="true" /> {c.refundNote}
          </p>
        </div>
      )}
    </aside>
  );
}
