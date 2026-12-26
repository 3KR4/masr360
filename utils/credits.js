// Shared maths and wording for M360 credits. The API decides what is really
// charged; everything here only previews it, with the same rules.

const toNumber = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

// toFixed first, so 0.1 + 0.2 style noise never tips a floor or a ceil over
const toCents = (value) => Number((toNumber(value) * 100).toFixed(6));
export const round2 = (value) => Math.round(toCents(value)) / 100;
export const floor2 = (value) => Math.floor(toCents(value)) / 100;
export const ceil2 = (value) => Math.ceil(toCents(value)) / 100;

/**
 * Credits are only ever shown, typed and spent as whole numbers. The API can
 * hold a fraction (an order of 682.50 takes 682.5): it stays in the balance,
 * unseen, and is never rounded up into a credit nobody has.
 */
export const wholeCredits = (value) => Math.trunc(round2(value));

/** "1,250": Latin digits like the site's prices. */
export const formatCredits = (value) => wholeCredits(value).toLocaleString("en-US");

/** The word that goes after a number of credits. */
export const creditsUnit = (value, locale) => {
  const n = Math.abs(wholeCredits(value));
  if (locale !== "AR") return n === 1 ? "credit" : "credits";
  const lastTwo = n % 100;
  return lastTwo >= 3 && lastTwo <= 10 ? "نقاط" : "نقطة";
};

/** "320 credits" / "320 نقطة" */
export const creditsText = (value, locale) =>
  `${formatCredits(value)} ${creditsUnit(value, locale)}`;

/** A typed amount: "١٢٫٥" or "12,5" → "12.5"; anything that isn't a number is dropped. */
export const cleanAmount = (text) => {
  const [whole, ...rest] = text
    .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
    .replace(/[٫,]/g, ".")
    .replace(/[^\d.]/g, "")
    .split(".");
  return rest.length ? `${whole}.${rest.join("").slice(0, 2)}` : whole;
};

/**
 * A typed number of credits. A dot stops it: "12.5" stays "12." while typing, so
 * it can never turn into 125. "1,250" pasted in is 1250.
 */
export const cleanCredits = (text) => {
  const [whole, ...rest] = cleanAmount(text.replace(/,(?=\d{3}(?!\d))/g, "")).split(".");
  return rest.length ? `${whole}.` : whole;
};

export const creditsToMoney = (credits, settings) =>
  round2(toNumber(credits) * toNumber(settings?.egpPerCredit));

/** False while an admin has paused paying with credits (cap set to 0). */
export const canRedeem = (settings) =>
  toNumber(settings?.egpPerCredit) > 0 && toNumber(settings?.maxRedeemPercent) > 0;

/**
 * How credits split an order. Same rule as the API: it takes the smallest of
 * what was asked for, what the order needs, and the admin's cap.
 *
 * `total` is the whole order, delivery included. `requested` is how many
 * credits the customer picked; null means "as many as possible".
 *
 * `used` is a whole number, for people. `exact` is what the API is asked for: the
 * same, except at the very top, where the order's own fraction goes along so
 * that no piasters are left to pay.
 */
export const getRedeemPlan = ({ balance, total, settings, requested = null, enabled = true }) => {
  const rate = toNumber(settings?.egpPerCredit);
  const capPercent = Math.min(100, Math.max(0, toNumber(settings?.maxRedeemPercent)));
  const wallet = Math.max(0, floor2(balance));
  const orderTotal = Math.max(0, round2(total));

  const capValue = floor2((orderTotal * capPercent) / 100);
  const needed = rate > 0 ? ceil2(capValue / rate) : 0;
  const have = wholeCredits(wallet);
  const reachesCap = wallet >= needed;
  const maxCredits = reachesCap ? Math.min(have, Math.ceil(needed)) : have;
  const maxValue =
    reachesCap && maxCredits > 0 ? capValue : Math.min(round2(maxCredits * rate), capValue);

  const asked = requested === null ? maxCredits : wholeCredits(requested);
  const used = enabled ? Math.min(Math.max(0, asked), maxCredits) : 0;
  const atTheTop = used > 0 && used === maxCredits;
  const exact = atTheTop && reachesCap ? needed : used;
  const value = atTheTop ? maxValue : Math.min(round2(used * rate), capValue);
  const due = round2(orderTotal - value);

  return {
    rate,
    capPercent,
    total: orderTotal,
    maxCredits,
    maxValue,
    // the same as a share of the order: a whole percent, never rounded up
    maxPercent:
      orderTotal > 0 ? Math.floor(Number(((maxValue * 100) / orderTotal).toFixed(6))) : 0,
    used,
    exact,
    value,
    due,
    spare: round2(wallet - exact), // left in the wallet, fraction included
    left: wholeCredits(wallet - exact),
    coversAll: used > 0 && due === 0,
    // could the balance pay for more, if the cap allowed it?
    cappedByShop: capPercent < 100 && needed > 0 && wallet >= needed,
  };
};

/** Ledger types, in the order the filters show them. */
export const TRANSACTION_TYPES = [
  "game_reward",
  "order_redeem",
  "order_refund",
  "hint_spend",
  "landing_import",
  "admin_adjust",
];

const OBJECT_ID = /^[0-9a-f]{24}$/i;
const toId = (ref) => {
  const id = ref && typeof ref === "object" ? ref._id || ref.id : ref;
  return OBJECT_ID.test(String(id || "")) ? String(id) : null;
};

/** The order or game a ledger row is about. The API doesn't name the game keys. */
export const getTransactionRefs = ({ meta } = {}) => ({
  orderId: toId(meta?.order) || toId(meta?.orderId),
  gameId: toId(meta?.game) || toId(meta?.gameId),
});

export const isObjectId = (value) => OBJECT_ID.test(String(value || "").trim());

export const getApiMessage = (err) => {
  const data = err?.response?.data;
  return data?.message || (Array.isArray(data?.errors) && data.errors[0]?.msg) || "";
};

/** Which of the known "can't pay with credits" answers this error is, if any. */
export const getRedeemErrorKey = (err) => {
  const message = getApiMessage(err);
  if (/not enough credits/i.test(message)) return "notEnough";
  if (/credits don.?t cover/i.test(message)) return "notCovered";
  if (/credits can.?t be used/i.test(message)) return "paused";
  return null;
};

// Our total and the API's can differ by a few piasters of rounding. When credits
// are meant to cover everything, offer a touch more so that never turns into
// "credits don't cover this order": the API only takes what it needs.
const ROUNDING_SLACK_EGP = 0.5;

/** The payment part of POST /orders for a plan. */
export const toPaymentFields = (plan, paymentMethod) => {
  if (!(plan.used > 0)) return { paymentMethod };
  if (!plan.coversAll) return { paymentMethod, creditsToUse: plan.exact };
  const slack = Math.min(plan.spare, ceil2(ROUNDING_SLACK_EGP / plan.rate));
  return { paymentMethod: "credits", creditsToUse: round2(plan.exact + slack) };
};
