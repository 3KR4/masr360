"use client";
import Image from "@/components/ui/AppImage";
import Host from "@/components/cast/Host";
import Link from "next/link";
import React, { useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  FaBoxOpen,
  FaBoxesStacked,
  FaTruckFast,
  FaCircleCheck,
  FaWallet,
  FaCalendarDays,
  FaBagShopping,
  FaTruck,
  FaArrowRight,
  FaArrowLeft,
  FaStore,
} from "react-icons/fa6";
import CoinIcon from "@/components/credits/CoinIcon";
import useTranslate from "@/Contexts/useTranslation";
import { mainContext } from "@/Contexts/mainContext";
import { useAuth } from "@/Contexts/AuthContext";
import { getAllOrders, getOrder } from "@/services/orders/orders.service";
import OrderDetailsModal from "@/components/OrderDetailsModal";
import OrderCredits from "@/components/orders/OrderCredits";
import OrderTracker from "@/components/orders/OrderTracker";
import PaymentIcon from "@/components/orders/PaymentIcon";
import {
  toKey,
  getOrderPricing,
  getItemsCount,
  getStatusGroup,
  getProductImage,
  getProductName,
  formatMoney,
  formatDate,
  shortOrderId,
} from "@/components/orders/orderHelpers";
import useRequireAuth from "@/hooks/client/useRequireAuth";
import { creditsText, round2 } from "@/utils/credits";
import "@/styles/pages/orders.css";
import MainTitle from "@/components/ui/MainTitle";

const FILTERS = ["all", "active", "delivered", "cancelled"];

// /orders?order=<id>: links from the credit history and the order confirmation
const getLinkedOrderId = () => new URLSearchParams(window.location.search).get("order");

export default function OrdersClient() {
  // Account-only page: guests go to login and come back here afterwards
  useRequireAuth({ page: true });
  const { locale } = useContext(mainContext);
  const { isAuthenticated, loading: authLoading } = useAuth();
  const t = useTranslate();
  const o = t.orders;

  const [ordersList, setOrdersList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [filter, setFilter] = useState("all");
  const [linkNotFound, setLinkNotFound] = useState(false);

  const fetchOrders = useCallback(async () => {
    if (!isAuthenticated) {
      setOrdersList([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const res = await getAllOrders({ page: 1, limit: 50, sort: "date,desc" });
      const data = Array.isArray(res?.data) ? res.data : [];
      setOrdersList(data);

      const linkedId = getLinkedOrderId();
      if (linkedId) {
        const linked =
          data.find((order) => order._id === linkedId) ||
          (await getOrder(linkedId).then((found) => found?.data, () => null));
        setSelectedOrder(linked || null);
        setLinkNotFound(!linked);
      }
    } catch (err) {
      console.error("Failed to fetch orders:", err);
      setOrdersList([]);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!authLoading) {
      fetchOrders();
    }
  }, [authLoading, fetchOrders]);

  // Numbers for the stats strip and the filter counters
  const stats = useMemo(() => {
    const counts = { all: ordersList.length, active: 0, delivered: 0, cancelled: 0 };
    let spent = 0;
    let creditsSpent = 0;
    ordersList.forEach((order) => {
      const group = getStatusGroup(toKey(order.orderStatus));
      counts[group] += 1;
      if (group === "cancelled") return;
      const { amountDue, credits } = getOrderPricing(order);
      spent += amountDue;
      creditsSpent += credits.used;
    });
    return { counts, spent: round2(spent), creditsSpent: round2(creditsSpent) };
  }, [ordersList]);

  const visibleOrders = useMemo(
    () =>
      filter === "all"
        ? ordersList
        : ordersList.filter((order) => getStatusGroup(toKey(order.orderStatus)) === filter),
    [ordersList, filter]
  );

  const Arrow = locale === "AR" ? FaArrowLeft : FaArrowRight;

  const statTiles = [
    { key: "total", icon: FaBoxesStacked, value: stats.counts.all, label: o.stats?.total || "Total orders" },
    { key: "active", icon: FaTruckFast, value: stats.counts.active, label: o.stats?.active || "In progress" },
    { key: "delivered", icon: FaCircleCheck, value: stats.counts.delivered, label: o.stats?.delivered || "Delivered" },
    {
      key: "spent",
      icon: FaWallet,
      value: formatMoney(stats.spent, locale),
      label: o.stats?.spent || "Total spent",
      extra: stats.creditsSpent > 0 ? creditsText(stats.creditsSpent, locale) : null,
    },
  ];

  const trackerLabels = {
    placed: o.tracker?.placed || "Placed",
    confirmed: o.tracker?.confirmed || "Confirmed",
    shipped: o.tracker?.shipped || "On the way",
    delivered: o.tracker?.delivered || "Delivered",
  };

  const isBusy = loading || authLoading;

  const closeOrder = () => {
    setSelectedOrder(null);
    // a refresh shouldn't open the same order again
    if (getLinkedOrderId()) window.history.replaceState(null, "", "/orders");
  };

  return (
    <div className="orders orders-page">
      <div className="title-holder pages container">
        <MainTitle as="h1">
          <span className="orders-title-full">{o.yourOrdersList}</span>
          <span className="orders-title-short">{o.yourOrdersShort || "Your orders"}</span>
        </MainTitle>
        <p className="sub-title">{o.subtitle}</p>
      </div>

      <div className="container">
        {isBusy ? (
          <OrdersSkeleton />
        ) : ordersList.length === 0 ? (
          <div className="orders-empty">
            <Host spot="noOrders" />
            <h2 className="orders-empty__title">{o.emptyOrders}</h2>
            <p className="orders-empty__text">{o.emptyMessage}</p>
            <Link href="/marketplace" className="main-button back-light-animation">
              <FaStore />
              {o.exploreMarketplace}
            </Link>
          </div>
        ) : (
          <>
            {/* Stats strip */}
            <div className="orders-stats">
              {statTiles.map((tile, index) => (
                <div
                  key={tile.key}
                  className={`orders-stat is-${tile.key}`}
                  style={{ "--i": index }}
                >
                  <span className="orders-stat__icon">
                    <tile.icon />
                  </span>
                  <div className="orders-stat__text">
                    <strong className="orders-stat__value">{tile.value}</strong>
                    <span className="orders-stat__label">{tile.label}</span>
                    {tile.extra && (
                      <span className="orders-stat__extra">
                        <CoinIcon /> + {tile.extra}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {linkNotFound && (
              <p className="orders-note" role="status">
                {o.linkNotFound}
              </p>
            )}

            {/* Filters */}
            <div className="orders-toolbar">
              <div className="orders-filters" role="tablist">
                {FILTERS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={filter === key}
                    className={`orders-filter ${filter === key ? "is-active" : ""}`}
                    onClick={() => setFilter(key)}
                  >
                    {o.filters?.[key] || key}
                    <span className="orders-filter__count">{stats.counts[key]}</span>
                  </button>
                ))}
              </div>
            </div>

            {visibleOrders.length === 0 ? (
              <div className="orders-empty is-filtered">
                <span className="orders-empty__icon">
                  <FaBoxOpen />
                </span>
                <p className="orders-empty__text">
                  {o.noFilterResults || "No orders in this section yet."}
                </p>
              </div>
            ) : (
              <div className="orders-grid" key={filter}>
                {visibleOrders.map((order, index) => {
                  const items = order.items || [];
                  const statusKey = toKey(order.orderStatus);
                  const paymentKey = toKey(order.paymentMethod);
                  const { finalTotal, deliveryFees, credits, amountDue, paidWithCredits } =
                    getOrderPricing(order);
                  const itemsCount = getItemsCount(order);
                  const firstName = getProductName(items[0]?.product, locale);
                  const extra = items.length - 1;
                  const preview = items.slice(0, 3);
                  const ended = getStatusGroup(statusKey) === "cancelled";
                  // what the customer hands over, once credits have done their part
                  const foot =
                    ended || !(credits.used > 0)
                      ? [o.orderTotal || "Order total", formatMoney(finalTotal, locale)]
                      : paidWithCredits
                        ? [o.credits.paidInFull, creditsText(credits.used, locale)]
                        : [
                            statusKey === "delivered" ? o.credits.paidOnDelivery : o.credits.due,
                            formatMoney(amountDue, locale),
                          ];

                  return (
                    <article
                      key={order._id}
                      className={`order-card status-${statusKey}`}
                      style={{ "--i": Math.min(index, 8) }}
                    >
                      {/* Product collage */}
                      <button
                        type="button"
                        className={`order-card__media count-${Math.max(preview.length, 1)}`}
                        onClick={() => setSelectedOrder(order)}
                        aria-label={o.viewDetails}
                      >
                        {preview.length > 0 ? (
                          preview.map((it, i) => (
                            <span className="order-card__media-cell" key={i}>
                              <Image
                                src={getProductImage(it.product)}
                                alt={getProductName(it.product, locale) || "Product"}
                                fill
                                sizes="(max-width: 768px) 100vw, 420px"
                              />
                              {i === 2 && items.length > 3 && (
                                <span className="order-card__more">+{items.length - 3}</span>
                              )}
                            </span>
                          ))
                        ) : (
                          <span className="order-card__media-cell is-empty">
                            <FaBagShopping />
                          </span>
                        )}
                        <span className="order-card__shade" />
                        <span className={`order-status-badge ${statusKey}`}>
                          <i />
                          {o.statusTypes?.[statusKey] || order.orderStatus}
                        </span>
                        <span className="order-card__id">#{shortOrderId(order._id)}</span>
                      </button>

                      <div className="order-card__body">
                        <div className="order-card__head">
                          <h3 className="order-card__title" title={firstName}>
                            {firstName || o.orderDetails}
                          </h3>
                          {extra > 0 && (
                            <span className="order-card__extra">
                              {o.moreItems(extra)}
                            </span>
                          )}
                        </div>

                        <p className="order-card__date">
                          <FaCalendarDays />
                          {o.placedOn || "Placed on"}{" "}
                          {formatDate(order.date || order.createdAt, locale)}
                        </p>

                        <OrderTracker
                          compact
                          statusKey={statusKey}
                          labels={trackerLabels}
                          endedText={
                            statusKey === "returned"
                              ? o.returnedNote || "This order was returned"
                              : o.cancelledNote || "This order was cancelled"
                          }
                        />

                        <ul className="order-card__facts">
                          <li>
                            <PaymentIcon method={paymentKey} />
                            <span>{o.paymentTypes?.[paymentKey] || order.paymentMethod || "—"}</span>
                          </li>
                          <li>
                            <FaBagShopping />
                            <span>{o.itemsCount(itemsCount)}</span>
                          </li>
                          <li>
                            <FaTruck />
                            <span>{o.shippingTypes?.standard || "Standard Shipping"}</span>
                          </li>
                          <li>
                            <FaTruckFast />
                            <span>
                              {deliveryFees > 0
                                ? formatMoney(deliveryFees, locale)
                                : o.free || "Free"}
                            </span>
                          </li>
                        </ul>

                        {(!paidWithCredits || ended) && <OrderCredits credits={credits} />}

                        <div className="order-card__foot">
                          <div className="order-card__total">
                            <span>{foot[0]}</span>
                            <strong>{foot[1]}</strong>
                          </div>
                          <button
                            type="button"
                            className="main-button order-card__cta"
                            onClick={() => setSelectedOrder(order)}
                          >
                            {o.viewDetails}
                            <Arrow />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      <OrderDetailsModal
        order={selectedOrder}
        isOpen={Boolean(selectedOrder)}
        onClose={closeOrder}
        onOrderCancelled={(cancelledId, changes) => {
          setOrdersList((prev) =>
            prev.map((ord) => (ord._id === cancelledId ? { ...ord, ...changes } : ord))
          );
        }}
      />
    </div>
  );
}

function OrdersSkeleton() {
  return (
    <div className="orders-skeleton" aria-busy="true">
      <div className="orders-stats">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="orders-stat is-skeleton">
            <span className="sk sk-circle" />
            <div className="orders-stat__text">
              <span className="sk sk-line w-60" />
              <span className="sk sk-line w-40" />
            </div>
          </div>
        ))}
      </div>
      <div className="orders-grid">
        {[0, 1, 2].map((i) => (
          <div key={i} className="order-card is-skeleton">
            <span className="sk sk-media" />
            <div className="order-card__body">
              <span className="sk sk-line w-70 h-lg" />
              <span className="sk sk-line w-40" />
              <span className="sk sk-line w-100 h-md" />
              <span className="sk sk-line w-90" />
              <span className="sk sk-line w-60" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
