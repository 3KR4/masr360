"use client";

import React, { useCallback, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "@/components/ui/AppImage";
import { FaEye, FaTrashAlt, FaBoxOpen } from "react-icons/fa";
import { FaRotateLeft } from "react-icons/fa6";
import CoinIcon from "@/components/credits/CoinIcon";
import { MdEdit } from "react-icons/md";
import { mainContext } from "@/Contexts/mainContext";
import { dashboard } from "@/Contexts/dashboard";
import useTranslate from "@/Contexts/useTranslation";
import { useNotification } from "@/Contexts/NotificationContext";
import { getAllOrders, getOrder, deleteOrder } from "@/services/orders/orders.service";
import Pagination from "@/components/settings/Pagination";
import OrderDetailsModal from "@/components/OrderDetailsModal";
import EditOrderModal from "@/components/dashboard/EditOrderModal";
import DeleteConfirmModal from "@/components/dashboard/DeleteConfirmModal";
import PaymentIcon from "@/components/orders/PaymentIcon";
import {
  formatMoney,
  getItemsCount,
  getOrderPricing,
  getProductImage,
  getProductName,
  toKey,
} from "@/components/orders/orderHelpers";
import { creditsText } from "@/utils/credits";
import "@/styles/pages/cart.css";
import "@/styles/pages/tables.css";
import "@/styles/dashboard/orders.css";

export default function DashboardOrdersPage() {
  const { screenSize, locale } = useContext(mainContext);
  const { searchText, filtersState, searchParams } = useContext(dashboard);
  const router = useRouter();
  const t = useTranslate();
  const { addNotification } = useNotification();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [editingOrderId, setEditingOrderId] = useState(null);
  const [deletingOrderId, setDeletingOrderId] = useState(null);
  const [orderToDelete, setOrderToDelete] = useState(null);

  // 10 items per page limit as requested
  const limit = 10;
  const dateLocale = locale === "AR" ? "ar-EG" : "en-US";
  const selectedStatus = filtersState?.status || "all";

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page,
        limit,
        sort: "date,desc",
      };

      if (searchText?.trim()) {
        params.search = searchText.trim();
      }

      if (selectedStatus && selectedStatus !== "all") {
        params.orderStatus = selectedStatus;
      }

      const res = await getAllOrders(params);
      const data = res?.data || [];
      const total = res?.total || data.length || 0;

      setOrders(Array.isArray(data) ? data : []);
      setTotalCount(total);
    } catch (err) {
      console.error("Failed to fetch dashboard orders:", err);
      setOrders([]);
      setTotalCount(0);
      addNotification({
        type: "error",
        message: err.response?.data?.message || "Failed to load orders",
      });
    } finally {
      setLoading(false);
    }
  }, [page, limit, searchText, selectedStatus, addNotification]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // ?order=<id> opens that order: links from a customer's credit history
  const linkedId = searchParams.get("order");
  useEffect(() => {
    if (!linkedId) return undefined;
    let alive = true;
    getOrder(linkedId).then(
      (res) => alive && setSelectedOrder(res?.data || null),
      (err) => {
        console.error("Failed to open the linked order:", err);
        if (alive) addNotification({ type: "error", message: t.orders.linkFailed });
      },
    );
    return () => {
      alive = false;
    };
  }, [linkedId, addNotification, t.orders.linkFailed]);

  const closeOrder = () => {
    setSelectedOrder(null);
    if (linkedId) router.replace("/dashboard/orders", { scroll: false });
  };

  // after an edit or a cancellation: the row and the open order stay in step
  const applyChanges = (id, changes) => {
    const apply = (order) => (order?._id === id ? { ...order, ...changes } : order);
    setOrders((prev) => prev.map(apply));
    setSelectedOrder(apply);
  };

  // Reset page to 1 when filters or search change
  useEffect(() => {
    setPage(1);
  }, [searchText, selectedStatus]);

  const pageCount = Math.max(1, Math.ceil((totalCount || 0) / limit));

  const handleDeleteOrder = async () => {
    if (!orderToDelete) return;
    const orderId = orderToDelete._id;

    setDeletingOrderId(orderId);
    try {
      await deleteOrder(orderId);
      setOrders((prev) => prev.filter((o) => o._id !== orderId));
      setTotalCount((prev) => Math.max(0, prev - 1));
      addNotification({
        type: "success",
        message:
          locale === "AR" ? "تم حذف الطلب بنجاح" : "Order deleted successfully",
      });
      setOrderToDelete(null);
    } catch (err) {
      console.error("Failed to delete order:", err);
      addNotification({
        type: "error",
        message: err.response?.data?.message || "Failed to delete order",
      });
    } finally {
      setDeletingOrderId(null);
    }
  };

  // Deleting an order gives its credits back, unless it was delivered
  const getDeleteNote = (order) => {
    if (!order) return null;
    const { credits } = getOrderPricing(order);
    if (!(credits.used > 0) || credits.refunded) return null;
    const amount = creditsText(credits.used, locale);
    return toKey(order.orderStatus) === "delivered"
      ? t.orders.credits.deleteKeeps(amount)
      : t.orders.credits.customerCancelNote(amount);
  };

  return (
    <div className="dash-holder">
      <div className="body">
        {/* Main Orders Table */}
        <div className="table-container order-table dashboard-orders-table">
          <div className="table-header">
            <div className="header-item">{t.orders.products || "Products"}</div>
            <div className="header-item">{t.orders.customer || "Customer"}</div>
            <div className="header-item">
              {t.orders.totalPrice || "Total Price"}
            </div>
            <div className="header-item">
              {t.orders.productsQuantity || "Qty"}
            </div>
            <div className="header-item">
              {t.orders.paymentMethod || "Payment"}
            </div>
            <div className="header-item">{t.orders.status || "Status"}</div>
            <div className="header-item">{t.orders.date || "Date"}</div>
            <div className="header-item">{t.orders.actions || "Actions"}</div>
          </div>

          <div className="table-items">
            {loading ? (
              <div style={{ textAlign: "center", padding: "40px" }}>
                <div className="loader" style={{ margin: "0 auto" }} />
                <p style={{ marginTop: "12px", color: "var(--paragraph)" }}>
                  {t.dashboard?.forms?.loading || "Loading orders..."}
                </p>
              </div>
            ) : orders.length > 0 ? (
              orders.map((item) => {
                const itemsList = item.items || [];
                const statusKey = toKey(item.orderStatus);
                const paymentKey = toKey(item.paymentMethod);
                const paymentStatusKey = toKey(item.paymentStatus);
                const { finalTotal, credits, amountDue } = getOrderPricing(item);
                const creditsLabel = creditsText(credits.used, locale);

                const customerUsername =
                  item.user?.username ||
                  item.user?.name ||
                  item.user?.fullName ||
                  item.customerName ||
                  "Customer";
                const customerEmail =
                  item.user?.email || item.user?.phoneNumber || "";

                return (
                  <div key={item._id} className="table-item">
                    {/* 🖼 Products Thumbnails */}
                    <div className="images">
                      {itemsList.slice(0, 3).map((it, idx) => {
                        const imgSrc = getProductImage(it.product);
                        const prodName = getProductName(it.product, locale) || "—";
                        return (
                          <Image
                            key={idx}
                            src={imgSrc}
                            alt={prodName}
                            width={48}
                            height={48}
                            className="product-image"
                            title={prodName}
                          />
                        );
                      })}
                      {itemsList.length > 3 && (
                        <span className="counter">+{itemsList.length - 3}</span>
                      )}
                    </div>

                    {/* 👤 Customer Info */}
                    <div className="order-customer-info">
                      <span className="order-customer-name">
                        {customerUsername}
                      </span>
                      {customerEmail && (
                        <span className="order-customer-email" dir="auto">
                          {customerEmail}
                        </span>
                      )}
                    </div>

                    {/* 💰 The whole order, and what credits paid of it */}
                    <div className="price order-money">
                      <strong>{formatMoney(finalTotal, locale)}</strong>
                      {credits.used > 0 &&
                        (credits.refunded ? (
                          <small
                            className="is-refunded"
                            title={t.orders.credits.customerRefunded(creditsLabel)}
                          >
                            <FaRotateLeft aria-hidden="true" /> {creditsLabel}
                          </small>
                        ) : (
                          <>
                            <small title={t.orders.credits.used(creditsLabel)}>
                              <CoinIcon /> {creditsLabel}
                            </small>
                            {amountDue > 0 && (
                              <span>{t.orders.credits.dueShort(formatMoney(amountDue, locale))}</span>
                            )}
                          </>
                        ))}
                    </div>

                    {/* 📦 Total Quantity */}
                    <p className="total-quantity">
                      {t.orders.itemsCount(getItemsCount(item))}
                    </p>

                    {/* 💳 How it's paid, and whether it was */}
                    <div className="payment order-payment">
                      <span>
                        <PaymentIcon method={paymentKey} />
                        {t.orders.paymentTypes[paymentKey] || item.paymentMethod}
                      </span>
                      {paymentStatusKey && (
                        <small className={`is-${paymentStatusKey}`}>
                          {t.orders.paymentStatusTypes[paymentStatusKey] || item.paymentStatus}
                        </small>
                      )}
                    </div>

                    {/* 📌 Order Status */}
                    <div className="status-holder">
                      <p className={`status ${statusKey}`}>
                        {t.orders.statusTypes?.[statusKey] || item.orderStatus}
                      </p>
                    </div>

                    {/* 📅 Date */}
                    <div className="date">
                      {new Date(item.date || item.createdAt).toLocaleDateString(
                        dateLocale,
                        {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        },
                      )}
                    </div>

                    {/* ⚙ Actions: View / Edit / Delete (matching places table) */}
                    <div className="actions">
                      <button
                        type="button"
                        className="dash-action-btn"
                        onClick={() => setSelectedOrder(item)}
                        title={t.dashboard?.tables?.view || "View"}
                      >
                        <FaEye className="view" />
                      </button>
                      <hr />
                      <button
                        type="button"
                        className="dash-action-btn"
                        onClick={() => setEditingOrderId(item._id)}
                        title={t.dashboard?.tables?.edit || "Edit"}
                      >
                        <MdEdit className="edit" />
                      </button>
                      <hr />
                      <button
                        type="button"
                        className="dash-action-btn"
                        onClick={() => setOrderToDelete(item)}
                        title={t.dashboard?.tables?.delete || "Delete"}
                      >
                        <FaTrashAlt className="delete" />
                      </button>
                    </div>
                  </div>
                );
              })
            ) : (
              <div style={{ textAlign: "center", padding: "50px 20px" }}>
                <FaBoxOpen
                  size={42}
                  style={{ color: "var(--main-color)", opacity: 0.7 }}
                />
                <h4
                  style={{ margin: "14px 0 6px", color: "var(--title-color)" }}
                >
                  {t.orders.emptyOrders || "No orders found"}
                </h4>
                <p style={{ color: "var(--paragraph)", fontSize: "14px" }}>
                  {locale === "AR"
                    ? "لا توجد طلبات تطابق الفلتر أو كلمة البحث المحددة."
                    : "No orders match the selected filter or search query."}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Pagination (limit is 10) */}
        {!loading && totalCount > limit && (
          <Pagination
            pageCount={pageCount}
            screenSize={screenSize}
            onPageChange={({ selected }) => setPage(selected + 1)}
            isDashBoard={true}
            forcePage={page - 1}
          />
        )}
      </div>

      {/* Order Details Modal (View) */}
      <OrderDetailsModal
        order={selectedOrder}
        isOpen={Boolean(selectedOrder)}
        onClose={closeOrder}
        onEdit={(ord) => {
          closeOrder();
          setEditingOrderId(ord._id);
        }}
        onDelete={() => {
          setOrderToDelete(selectedOrder);
          closeOrder();
        }}
        onOrderCancelled={applyChanges}
      />

      {/* Edit Order Modal */}
      <EditOrderModal
        orderId={editingOrderId}
        isOpen={Boolean(editingOrderId)}
        onClose={() => setEditingOrderId(null)}
        onOrderUpdated={applyChanges}
      />

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={Boolean(orderToDelete)}
        onClose={() => setOrderToDelete(null)}
        onConfirm={handleDeleteOrder}
        title={locale === "AR" ? "حذف الطلب" : "Delete Order"}
        message={
          locale === "AR"
            ? "هل أنت متأكد من رغبتك في حذف هذا الطلب؟ لا يمكن التراجع عن هذا الإجراء."
            : "Are you sure you want to delete this order? This action cannot be undone."
        }
        itemName={`#${String(orderToDelete?._id).slice(-8).toUpperCase()} - ${orderToDelete?.user?.username || orderToDelete?.customerName || ""}`}
        note={getDeleteNote(orderToDelete)}
        loading={Boolean(deletingOrderId)}
      />
    </div>
  );
}
