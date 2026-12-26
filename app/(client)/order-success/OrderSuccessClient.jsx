"use client";
import React, { Suspense, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FaCheck, FaReceipt, FaStore, FaArrowRight, FaArrowLeft } from "react-icons/fa6";
import { mainContext } from "@/Contexts/mainContext";
import { useAuth } from "@/Contexts/AuthContext";
import useTranslate from "@/Contexts/useTranslation";
import Host from "@/components/cast/Host";
import CreditCoin from "@/components/credits/CreditCoin";
import OrderReceipt from "@/components/checkout/OrderReceipt";
import OrderTracker from "@/components/orders/OrderTracker";
import {
  getOrderPricing,
  getProductImage,
  getProductLine,
  shortOrderId,
  toKey,
} from "@/components/orders/orderHelpers";
import { getOrder } from "@/services/orders/orders.service";
import { creditsText } from "@/utils/credits";
import "@/styles/components/order-details-modal.css";
import "@/styles/pages/order-success.css";

const COINS = Array.from({ length: 12 }, (_, i) => i);

/** The placed order. null while it loads, false if it can't be shown. */
function usePlacedOrder(orderId) {
  const { isAuthenticated, loading } = useAuth();
  const [order, setOrder] = useState(null);
  const canLoad = Boolean(orderId) && isAuthenticated;

  useEffect(() => {
    if (!canLoad) return undefined;
    let alive = true;
    getOrder(orderId).then(
      (res) => alive && setOrder(res?.data?._id ? res.data : false),
      () => alive && setOrder(false),
    );
    return () => {
      alive = false;
    };
  }, [canLoad, orderId]);

  return canLoad || loading ? order : false;
}

function PlacedOrderReceipt({ order }) {
  const { subtotal, discount, deliveryFees, finalTotal, credits, amountDue } =
    getOrderPricing(order);
  const items = (order.items || []).map((item, index) => {
    const { qty, rawPrice, sale, lineTotal } = getProductLine(item);
    return {
      ...item.product,
      id: item._id || `${item.product?._id}-${index}`,
      quantity: qty,
      price: rawPrice,
      sale,
      images: [getProductImage(item.product)],
      lineTotal,
    };
  });

  return (
    <OrderReceipt
      items={items}
      getTotalPrice={(item) => item.lineTotal}
      subtotal={subtotal - discount}
      shipping={deliveryFees}
      plan={{ used: credits.used, value: credits.value, total: finalTotal, due: amountDue }}
    />
  );
}

function OrderSuccessContent() {
  const { locale } = useContext(mainContext);
  const { creditsBalance } = useAuth();
  const t = useTranslate();
  const s = t.orderSuccess;
  const orderId = useSearchParams().get("orderId");
  const order = usePlacedOrder(orderId);
  const Arrow = locale === "AR" ? FaArrowLeft : FaArrowRight;
  const paidWithCredits = order ? getOrderPricing(order).credits.used > 0 : false;

  return (
    <div className={`order-success-wrapper container ${order === false ? "" : "has-receipt"}`}>
      <div className="order-success-card">
        <div className="order-success-icon-wrap">
          <div className="order-success-ring" />
          {paidWithCredits && (
            <div className="order-success-coins" aria-hidden="true">
              {COINS.map((i) => (
                <i key={i} style={{ "--a": `${i * 30}deg`, "--far": i % 2 ? "118px" : "84px" }} />
              ))}
            </div>
          )}
          <Host spot="orderPlaced" enter={paidWithCredits ? "pour" : "cheer"} />
          <span className="order-success-tick">
            <FaCheck aria-hidden="true" />
          </span>
        </div>

        <h1 className="order-success-title">{s.title}</h1>
        <p className="order-success-desc">{s.text}</p>

        {orderId && (
          <div className="order-success-badge-container">
            <span>{s.reference}</span>
            <strong>#{shortOrderId(orderId)}</strong>
          </div>
        )}

        <section className="order-success-next" aria-label={s.next}>
          <h2>{s.next}</h2>
          <OrderTracker
            statusKey={toKey((order && order.orderStatus) || "pending")}
            labels={t.orders.tracker}
          />
        </section>

        {paidWithCredits && (
          <Link href="/credits" className="order-success-balance">
            <CreditCoin size={38} />
            <strong>{s.balance(creditsText(creditsBalance, locale))}</strong>
            <span>
              {s.balanceLink} <Arrow aria-hidden="true" />
            </span>
          </Link>
        )}

        <div className="order-success-actions">
          <Link
            href={orderId ? `/orders?order=${orderId}` : "/orders"}
            className="btn-success-primary"
          >
            <FaReceipt aria-hidden="true" />
            <span>{orderId ? s.view : s.viewAll}</span>
          </Link>
          <Link href="/marketplace" className="btn-success-secondary">
            <FaStore aria-hidden="true" />
            <span>{s.shop}</span>
          </Link>
        </div>
      </div>

      {order && <PlacedOrderReceipt order={order} />}
      {order === null && <div className="order-success-skeleton" aria-hidden="true" />}
    </div>
  );
}

export default function OrderSuccessClient() {
  return (
    <Suspense
      fallback={
        <div className="order-success-wrapper container">
          <div className="loader" style={{ margin: "60px auto" }} />
        </div>
      }
    >
      <OrderSuccessContent />
    </Suspense>
  );
}
