// Shared helpers for the client Orders page and the Order Details modal.
// They only read the order object the backend already returns.
import { creditsToMoney, round2, wholeCredits } from "@/utils/credits";

export const toKey = (value) =>
  String(value || "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "_");

const num = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

const hasValue = (value) => value !== undefined && value !== null && value !== "";

/**
 * What an order costs and how it gets paid. `finalTotal` is the whole order,
 * delivery included; `amountDue` is what is left of it after credits.
 */
export const getOrderPricing = (order = {}) => {
  const priceAfterDiscount = hasValue(order.priceAfterDiscount)
    ? num(order.priceAfterDiscount)
    : num(order.totalPrice);

  const deliveryFees = hasValue(order.dilveryFees)
    ? num(order.dilveryFees)
    : hasValue(order.deliveryFees)
      ? num(order.deliveryFees)
      : 0;

  const discount = num(order.discount);
  const subtotal =
    discount > 0 && order.totalPrice ? num(order.totalPrice) : priceAfterDiscount;

  const finalTotal = round2(priceAfterDiscount + deliveryFees);
  const credits = {
    // whole, like every credit on the site. Up, not down: an order of 682.50 was
    // placed as "683 credits"
    used: Math.ceil(round2(order.credits?.used)),
    value: num(order.credits?.value),
    refunded: Boolean(order.credits?.refunded),
  };
  const amountDue = hasValue(order.amountDue)
    ? num(order.amountDue)
    : Math.max(0, round2(finalTotal - credits.value));

  return {
    subtotal,
    discount,
    deliveryFees,
    finalTotal,
    credits,
    amountDue,
    paidWithCredits: credits.used > 0 && amountDue === 0,
  };
};

export const getItemsCount = (order = {}) =>
  (order.items || []).reduce((sum, it) => sum + (Number(it.quantity) || 1), 0);

// Groups used by the page filters and the tracker
export const ACTIVE_STATUSES = ["pending", "confirmed", "processing", "shipped"];
export const ENDED_STATUSES = ["cancelled", "returned"];

export const getStatusGroup = (statusKey) => {
  if (statusKey === "delivered") return "delivered";
  if (ENDED_STATUSES.includes(statusKey)) return "cancelled";
  return "active";
};

// Placed -> Confirmed -> On the way -> Delivered
export const TRACKER_STEPS = ["placed", "confirmed", "shipped", "delivered"];

export const getTrackerIndex = (statusKey) => {
  switch (statusKey) {
    case "confirmed":
    case "processing":
      return 1;
    case "shipped":
      return 2;
    case "delivered":
      return 3;
    default:
      return 0;
  }
};

const pickImage = (value) => {
  if (!value) return null;
  if (typeof value === "string") return value;
  return value.url || value.secure_url || null;
};

export const getProductImage = (product) => {
  if (!product) return "/placeholder.png";
  if (Array.isArray(product.imgs) && product.imgs[0]) {
    return pickImage(product.imgs[0]) || "/placeholder.png";
  }
  if (Array.isArray(product.images) && product.images[0]) {
    return pickImage(product.images[0]) || "/placeholder.png";
  }
  if (product.img) return pickImage(product.img) || "/placeholder.png";
  return "/placeholder.png";
};

const translated = (entity, locale) => {
  if (!entity || typeof entity !== "object") return null;
  const upper = String(locale || "EN").toUpperCase();
  return (
    entity.translations?.[upper] ||
    entity.translations?.[upper.toLowerCase()] ||
    entity.translations?.[locale] ||
    null
  );
};

export const getProductName = (product, locale) => {
  if (!product) return "";
  return translated(product, locale)?.name || product.name || "";
};

export const getCategoryName = (category, locale) => {
  if (!category) return "";
  if (typeof category === "string") return "";
  return translated(category, locale)?.name || category.name || "";
};

export const getProductLine = (item = {}) => {
  const product = item.product || {};
  const rawPrice = num(product.price || item.price);
  const sale = num(product.discount);
  const unitPrice = sale > 0 ? rawPrice - (rawPrice * sale) / 100 : rawPrice;
  const qty = Number(item.quantity) || 1;
  const lineTotal = hasValue(item.itemTotal) ? num(item.itemTotal) : unitPrice * qty;
  return {
    id: product._id || product.id || item._id,
    rawPrice,
    sale,
    unitPrice,
    qty,
    lineTotal,
  };
};

export const formatMoney = (value, locale) => {
  // Latin digits in both languages, like the rest of the site's prices
  const formatted = num(value).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${formatted} ${locale === "AR" ? "ج.م" : "L.E"}`;
};

/** The same without ".00", for a sum that stands next to credits. */
const formatMoneyShort = (value, locale) => formatMoney(value, locale).replace(".00", "");

/** What one credit is worth: "1 L.E", "0.25 L.E". */
export const formatRate = (settings, locale) => formatMoneyShort(settings.egpPerCredit, locale);

/** What a number of credits is worth, in whole pounds (piasters only below one). */
export const formatWorth = (credits, settings, locale) => {
  const worth = creditsToMoney(wholeCredits(credits), settings);
  return formatMoneyShort(worth < 1 ? worth : Math.trunc(worth), locale);
};

export const formatDate = (value, locale, withTime = false) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(locale === "AR" ? "ar-EG" : "en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
};

export const shortOrderId = (id) => String(id || "").slice(-8).toUpperCase();
