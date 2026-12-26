"use client";
import "@/styles/pages/checkout.css";
import Host from "@/components/cast/Host";
import { FaCreditCard, FaMoneyBillWave, FaWallet } from "react-icons/fa6";
import { SiContactlesspayment } from "react-icons/si";
import useTranslate from "@/Contexts/useTranslation";

// `available` flips a method on once the API can take it
const METHODS = [
  { value: "cash", Icon: FaMoneyBillWave, name: "cashOnDelivery", available: true },
  { value: "visa", Icon: FaCreditCard, name: "creditCard" },
  { value: "wallet", Icon: FaWallet, name: "vodafoneCash" },
  { value: "instapay", Icon: SiContactlesspayment, name: "instapay" },
];

/**
 * How the money part of the order is paid. When credits cover everything there
 * is nothing left to choose, so the list gives way to a short confirmation.
 */
export default function PaymentMethods({ value, onChange, plan }) {
  const t = useTranslate();
  const c = t.credits.pay;

  if (plan.coversAll) {
    return (
      <section className="form-section pay-covered">
        <div>
          <h2>{c.coveredTitle}</h2>
          <p>{c.coveredText}</p>
        </div>
        <Host spot="paidWithCredits" />
      </section>
    );
  }

  return (
    <section className="form-section pay-methods">
      <h2 className="section-title">{plan.used > 0 ? c.payRest : c.payHow}</h2>
      <div className="pm-grid" role="radiogroup" aria-label={t.cart.paymentMethod}>
        {METHODS.map(({ value: method, Icon, name, available }) => (
          <label key={method} className={`pm ${available ? "" : "is-soon"}`}>
            <input
              type="radio"
              name="payment-method"
              value={method}
              checked={value === method}
              disabled={!available}
              onChange={() => onChange(method)}
            />
            <span className="pm-icon">
              <Icon aria-hidden="true" />
            </span>
            <span className="pm-text">
              <strong>{t.cart[name]}</strong>
              <small>{available ? t.cart.cashDesc : t.cart.notAvailableYet}</small>
            </span>
            {available ? (
              <span className="pm-dot" aria-hidden="true" />
            ) : (
              <span className="pm-soon">{t.cart.comingSoon}</span>
            )}
          </label>
        ))}
      </div>
    </section>
  );
}
