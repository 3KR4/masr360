"use client";

import React, { useContext, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Image from "@/components/ui/AppImage";
import Link from "next/link";
import {
  FaBan,
  FaReceipt,
  FaCopy,
  FaCheck,
  FaUser,
  FaEnvelope,
  FaPhone,
  FaLocationDot,
  FaMapLocationDot,
  FaArrowUpRightFromSquare,
  FaCalendarDays,
  FaBagShopping,
  FaTrashCan,
  FaPenToSquare,
  FaWallet,
  FaTag,
} from "react-icons/fa6";
import CoinIcon from "@/components/credits/CoinIcon";
import { mainContext } from "@/Contexts/mainContext";
import useTranslate from "@/Contexts/useTranslation";
import { cancelOrder } from "@/services/orders/orders.service";
import { useAuth } from "@/Contexts/AuthContext";
import { useNotification } from "@/Contexts/NotificationContext";
import OrderCredits from "@/components/orders/OrderCredits";
import OrderTracker from "@/components/orders/OrderTracker";
import PaymentIcon from "@/components/orders/PaymentIcon";
import {
  ENDED_STATUSES,
  toKey,
  getOrderPricing,
  getItemsCount,
  getProductImage,
  getProductName,
  getCategoryName,
  getProductLine,
  formatMoney,
  formatDate,
  shortOrderId,
} from "@/components/orders/orderHelpers";
import { creditsText } from "@/utils/credits";
import "@/styles/components/order-details-modal.css";

const CLOSE_MS = 260;

export default function OrderDetailsModal({
  order,
  isOpen,
  onClose,
  onOrderCancelled,
  onEdit,
  onDelete,
}) {
  const { locale } = useContext(mainContext);
  const t = useTranslate();
  const o = t.orders;
  const { addNotification } = useNotification();
  const { user: viewer, refreshUser } = useAuth();

  const [mounted, setMounted] = useState(false);
  const [currentOrder, setCurrentOrder] = useState(order);
  const [closing, setClosing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelError, setCancelError] = useState(null);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (order) setCurrentOrder(order);
    setShowCancelConfirm(false);
    setCancelError(null);
    setCopied(false);
    setClosing(false);
  }, [order]);

  // Plays the exit animation, then tells the parent
  const requestClose = () => {
    if (closing) return;
    setClosing(true);
    setTimeout(() => {
      setClosing(false);
      onClose?.();
    }, CLOSE_MS);
  };

  // Escape closes the confirmation first, then the modal
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key !== "Escape") return;
      if (showCancelConfirm) {
        if (!isCancelling) setShowCancelConfirm(false);
      } else {
        requestClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  // Lock the page behind the modal
  useEffect(() => {
    if (!isOpen) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, [isOpen]);

  if (!mounted || !isOpen || !currentOrder) return null;

  const statusKey = toKey(currentOrder.orderStatus);
  const paymentKey = toKey(currentOrder.paymentMethod);
  const paymentStatusKey = toKey(currentOrder.paymentStatus);
  const isPending = statusKey === "pending";
  const isAdminView = Boolean(onEdit || onDelete);

  const itemsList = currentOrder.items || [];
  const totalItemsCount = getItemsCount(currentOrder);
  const { subtotal, discount, deliveryFees, finalTotal, credits, amountDue, paidWithCredits } =
    getOrderPricing(currentOrder);

  // Credits that went back no longer pay for anything
  const creditsApply = credits.used > 0 && !credits.refunded;
  const total = creditsApply ? amountDue : finalTotal;
  const getTotalLabel = () => {
    if (!creditsApply || ENDED_STATUSES.includes(statusKey)) return o.finalTotal || "Final total";
    if (paidWithCredits) return o.credits.left;
    return statusKey === "delivered" ? o.credits.paidOnDelivery : o.credits.due;
  };

  // Customer
  const user = currentOrder.user || {};
  const ownerId = typeof user === "string" ? user : user._id;
  // an admin looking at somebody else's order
  const forCustomer = Boolean(ownerId && viewer?._id && ownerId !== viewer._id);
  const customerName =
    user.username || user.name || user.fullName || currentOrder.customerName || "—";
  const customerEmail = user.email || "";
  const customerPhone = user.phoneNumber || user.phone || "";
  const initial = customerName !== "—" ? customerName.trim().charAt(0).toUpperCase() : "?";

  // Address
  const location = currentOrder.location || {};
  const addressRows = [
    { label: o.city || "City", value: location.city },
    { label: o.street || "Street", value: location.street },
    { label: o.home || "Apt / Building", value: location.home },
  ].filter((row) => row.value);
  const fullAddress = location.fullAddress;
  const mapLink = location.googleMapsLink || null;

  const orderDate = formatDate(currentOrder.date || currentOrder.createdAt, locale, true);
  const orderId = shortOrderId(currentOrder._id);

  const trackerLabels = {
    placed: o.tracker?.placed || "Placed",
    confirmed: o.tracker?.confirmed || "Confirmed",
    shipped: o.tracker?.shipped || "On the way",
    delivered: o.tracker?.delivered || "Delivered",
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(String(currentOrder._id || ""));
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked: nothing to do */
    }
  };

  const handleCancelOrder = async () => {
    if (!currentOrder?._id) return;
    setIsCancelling(true);
    setCancelError(null);

    try {
      const res = await cancelOrder(currentOrder._id);
      const updated = res?.data || {};
      const usedCredits = credits.used > 0;
      // Take only what a cancellation changes: the answer may not carry the
      // full products this screen is showing
      const changes = {
        orderStatus: updated.orderStatus || "cancelled",
        paymentStatus: updated.paymentStatus || currentOrder.paymentStatus,
        ...(usedCredits && {
          credits: { ...currentOrder.credits, refunded: true, ...updated.credits },
        }),
      };
      setCurrentOrder({ ...currentOrder, ...changes });
      setShowCancelConfirm(false);
      onOrderCancelled?.(currentOrder._id, changes);
      if (usedCredits) refreshUser().catch(() => {});
      addNotification({
        type: "success",
        message:
          usedCredits && !forCustomer
            ? o.credits.cancelled(creditsText(credits.used, locale))
            : o.cancelSuccess || "Order cancelled successfully.",
      });
    } catch (err) {
      console.error("Failed to cancel order:", err);
      const errMsg =
        err.response?.data?.message ||
        err.response?.data?.errors?.[0]?.msg ||
        o.cancelFailed ||
        "Failed to cancel order.";
      setCancelError(errMsg);
      addNotification({ type: "error", message: errMsg });
    } finally {
      setIsCancelling(false);
    }
  };

  return createPortal(
    <>
      <div
        className={`odm-overlay ${closing ? "is-closing" : ""}`}
        onClick={requestClose}
        dir={locale === "AR" ? "rtl" : "ltr"}
      >
        <div
          className={`odm status-${statusKey}`}
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-labelledby="odm-title"
        >

          {/* ---------- Header ---------- */}
          <div className="odm-head">
            <span className="odm-head__icon">
              <FaReceipt />
            </span>
            <div className="odm-head__text">
              <span className="odm-head__eyebrow">{o.orderDetails || "Order details"}</span>
              <h2 id="odm-title" className="odm-head__title">
                #{orderId}
                <button
                  type="button"
                  className={`odm-copy ${copied ? "is-copied" : ""}`}
                  onClick={handleCopy}
                  title={o.copyId || "Copy order number"}
                  aria-label={o.copyId || "Copy order number"}
                >
                  {copied ? <FaCheck /> : <FaCopy />}
                  {copied && <span className="odm-copy__tip">{o.copied || "Copied!"}</span>}
                </button>
              </h2>
              <span className="odm-head__date">
                <FaCalendarDays />
                {orderDate}
              </span>
            </div>
            <span className={`order-status-badge ${statusKey}`}>
              <i />
              {o.statusTypes?.[statusKey] || currentOrder.orderStatus}
            </span>
          </div>

          {/* ---------- Body ---------- */}
          <div className="odm-body">
            <div className="odm-tracker-card">
              <OrderTracker
                statusKey={statusKey}
                labels={trackerLabels}
                endedText={
                  statusKey === "returned"
                    ? o.returnedNote || "This order was returned"
                    : o.cancelledNote || "This order was cancelled"
                }
              />
            </div>

            <div className="odm-layout">
              {/* Products */}
              <section className="odm-section odm-products">
                <h3 className="odm-section__title">
                  <FaBagShopping />
                  {o.orderProducts || "Order products"}
                  <span className="odm-chip">{totalItemsCount}</span>
                </h3>

                {itemsList.length > 0 ? (
                  <div className="odm-product-list">
                    {itemsList.map((item, idx) => {
                      const prod = item.product || {};
                      const name = getProductName(prod, locale) || "—";
                      const category =
                        getCategoryName(prod.subCategory, locale) ||
                        getCategoryName(prod.category, locale);
                      const { id, rawPrice, sale, unitPrice, qty, lineTotal } =
                        getProductLine(item);

                      return (
                        <article
                          key={item._id || idx}
                          className="odm-product"
                          style={{ "--i": Math.min(idx, 8) }}
                        >
                          <Link
                            href={`/marketplace/${id}`}
                            className="odm-product__img"
                            onClick={onClose}
                          >
                            <Image
                              src={getProductImage(prod)}
                              alt={name}
                              fill
                              sizes="120px"
                            />
                            {sale > 0 && <span className="odm-product__sale">-{sale}%</span>}
                          </Link>

                          <div className="odm-product__info">
                            {category && (
                              <span className="odm-product__cat">
                                <FaTag />
                                {category}
                              </span>
                            )}
                            <Link
                              href={`/marketplace/${id}`}
                              className="odm-product__name"
                              onClick={onClose}
                              title={name}
                            >
                              {name}
                            </Link>
                            <div className="odm-product__price">
                              <strong>{formatMoney(unitPrice, locale)}</strong>
                              {sale > 0 && <del>{formatMoney(rawPrice, locale)}</del>}
                              <span className="odm-product__each">
                                / {o.each || "each"}
                              </span>
                            </div>
                          </div>

                          <div className="odm-product__end">
                            <span className="odm-product__qty">
                              × {String(qty).padStart(2, "0")}
                            </span>
                            <strong className="odm-product__total">
                              {formatMoney(lineTotal, locale)}
                            </strong>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <p className="odm-empty">{o.noProducts || "No products in this order"}</p>
                )}
              </section>

              {/* Side: summary + customer + address */}
              <aside className="odm-side">
                <section className="odm-section odm-summary">
                  <h3 className="odm-section__title">
                    <FaWallet />
                    {o.paymentSummary || "Payment summary"}
                  </h3>
                  <ul className="odm-rows">
                    <li>
                      <span>{o.paymentMethod || "Payment method"}</span>
                      <strong className="odm-pay">
                        <PaymentIcon method={paymentKey} />
                        {o.paymentTypes?.[paymentKey] || currentOrder.paymentMethod || "—"}
                      </strong>
                    </li>
                    {/* customers only hear about it once something was paid */}
                    {paymentStatusKey && (isAdminView || paymentStatusKey !== "pending") && (
                      <li>
                        <span>{o.paymentStatus || "Payment status"}</span>
                        <strong className={`odm-paystate is-${paymentStatusKey}`}>
                          {o.paymentStatusTypes?.[paymentStatusKey] || currentOrder.paymentStatus}
                        </strong>
                      </li>
                    )}
                    <li>
                      <span>{o.totalItems || "Total items"}</span>
                      <strong>{String(totalItemsCount).padStart(2, "0")}</strong>
                    </li>
                  </ul>
                  <ul className="odm-rows odm-rows--money">
                    <li>
                      <span>{o.subtotal || "Subtotal"}</span>
                      <strong>{formatMoney(subtotal, locale)}</strong>
                    </li>
                    {discount > 0 && (
                      <li className="is-discount">
                        <span>{o.discount || "Discount"}</span>
                        <strong>-{formatMoney(discount, locale)}</strong>
                      </li>
                    )}
                    <li>
                      <span>{o.deliveryFees || "Delivery fees"}</span>
                      <strong>
                        {deliveryFees > 0 ? formatMoney(deliveryFees, locale) : o.free || "Free"}
                      </strong>
                    </li>
                    {creditsApply && (
                      <li className="is-discount">
                        <span>
                          <CoinIcon /> {creditsText(credits.used, locale)}
                        </span>
                        <strong>-{formatMoney(credits.value, locale)}</strong>
                      </li>
                    )}
                  </ul>
                  <div className="odm-grand">
                    <span>{getTotalLabel()}</span>
                    <strong>{formatMoney(total, locale)}</strong>
                  </div>
                  {credits.refunded && (
                    <OrderCredits credits={credits} forCustomer={forCustomer} />
                  )}
                </section>

                <section className="odm-section odm-customer">
                  <h3 className="odm-section__title">
                    <FaUser />
                    {o.customer || "Customer"}
                  </h3>
                  <div className="odm-person">
                    <span className="odm-person__avatar">{initial}</span>
                    <div className="odm-person__text">
                      <strong>{customerName}</strong>
                      {customerEmail && (
                        <a href={`mailto:${customerEmail}`} className="odm-link-row">
                          <FaEnvelope />
                          <span dir="ltr">{customerEmail}</span>
                        </a>
                      )}
                      {customerPhone && (
                        <a href={`tel:${customerPhone}`} className="odm-link-row">
                          <FaPhone />
                          <span dir="ltr">{customerPhone}</span>
                        </a>
                      )}
                      {isAdminView && ownerId && (
                        <Link
                          href={`/dashboard/credits?user=${ownerId}`}
                          className="odm-link-row"
                          onClick={onClose}
                        >
                          <CoinIcon />
                          <span>{o.credits.history}</span>
                        </Link>
                      )}
                    </div>
                  </div>
                </section>

                <section className="odm-section odm-address">
                  <h3 className="odm-section__title">
                    <FaLocationDot />
                    {o.address || "Address"}
                  </h3>
                  {addressRows.length > 0 || fullAddress ? (
                    <>
                      {fullAddress && <p className="odm-address__full">{fullAddress}</p>}
                      {addressRows.length > 0 && (
                        <ul className="odm-rows">
                          {addressRows.map((row) => (
                            <li key={row.label}>
                              <span>{row.label}</span>
                              <strong>{row.value}</strong>
                            </li>
                          ))}
                        </ul>
                      )}
                    </>
                  ) : (
                    <p className="odm-empty">—</p>
                  )}
                  {mapLink && (
                    <a
                      href={mapLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="odm-map-btn"
                    >
                      <FaMapLocationDot />
                      {o.viewOnMap || "View on Google Maps"}
                      <FaArrowUpRightFromSquare className="odm-map-btn__ext" />
                    </a>
                  )}
                </section>
              </aside>
            </div>
          </div>

          {/* ---------- Footer ---------- */}
          <div className="odm-foot">
            <div className="odm-foot__actions">
              {isPending && (
                <button
                  type="button"
                  className="odm-btn is-danger"
                  onClick={() => {
                    setCancelError(null);
                    setShowCancelConfirm(true);
                  }}
                >
                  <FaBan />
                  {o.cancelOrder || "Cancel order"}
                </button>
              )}
              {onEdit && (
                <button
                  type="button"
                  className="odm-btn is-accent"
                  onClick={() => onEdit(currentOrder)}
                >
                  <FaPenToSquare />
                  {locale === "AR" ? "تعديل الطلب" : "Edit Order"}
                </button>
              )}
              {onDelete && (
                <button
                  type="button"
                  className="odm-btn is-danger"
                  onClick={() => onDelete(currentOrder._id)}
                >
                  <FaTrashCan />
                  {locale === "AR" ? "حذف الطلب" : "Delete Order"}
                </button>
              )}
            </div>
            <button type="button" className="main-button odm-done" onClick={requestClose}>
              {o.close || "Close"}
            </button>
          </div>
        </div>
      </div>

      {/* Cancel confirmation, on top of the details modal */}
      {showCancelConfirm && (
        <div
          className="odm-confirm-overlay"
          onClick={() => !isCancelling && setShowCancelConfirm(false)}
          dir={locale === "AR" ? "rtl" : "ltr"}
        >
          <div
            className="odm-confirm"
            onClick={(e) => e.stopPropagation()}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="odm-confirm-title"
          >
            <span className="odm-confirm__icon">
              <FaBan />
            </span>
            <h3 id="odm-confirm-title" className="odm-confirm__title">
              {o.cancelConfirmTitle || "Cancel order?"}
            </h3>
            <p className="odm-confirm__text">
              {o.cancelConfirmMessage ||
                "Are you sure you want to cancel this order? This action cannot be undone."}
            </p>
            <p className="odm-confirm__order">
              #{orderId} · {formatMoney(finalTotal, locale)}
            </p>
            {creditsApply && (
              <p className="odm-confirm__credits">
                <CoinIcon />
                {(forCustomer ? o.credits.customerCancelNote : o.credits.cancelNote)(
                  creditsText(credits.used, locale)
                )}
              </p>
            )}
            {cancelError && <p className="odm-confirm__error">{cancelError}</p>}
            <div className="odm-confirm__actions">
              <button
                type="button"
                className="odm-btn is-ghost"
                onClick={() => setShowCancelConfirm(false)}
                disabled={isCancelling}
              >
                {o.keepOrder || o.close || "Keep order"}
              </button>
              <button
                type="button"
                className="odm-btn is-danger is-solid"
                onClick={handleCancelOrder}
                disabled={isCancelling}
              >
                {isCancelling && <span className="odm-spinner" />}
                {isCancelling ? o.cancelling || "Cancelling..." : o.confirm || "Yes, cancel"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>,
    document.body
  );
}
