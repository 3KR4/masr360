import api from "../axios";
import { ENDPOINTS } from "../endpoints";

const num = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

const toSettings = (raw = {}) => ({
  egpPerCredit: num(raw.egpPerCredit),
  maxRedeemPercent: num(raw.maxRedeemPercent),
  updatedAt: raw.updatedAt || null,
});

const toHistory = (raw = {}) => ({
  user: raw.user || null,
  balance: num(raw.balance),
  transactions: Array.isArray(raw.data) ? raw.data : [],
  total: num(raw.total),
  page: num(raw.page, 1),
  totalPages: Math.max(1, num(raw.totalPages, 1)),
});

// `type` is only sent when a filter is picked: the API rejects an empty one
const historyParams = ({ type, page = 1, limit = 10 } = {}) => ({
  page,
  limit,
  ...(type ? { type } : {}),
});

// Until an admin saves the rules once, the API answers with its defaults, stamped
// with the time of the request: not a date anybody changed them on
const FRESH_STAMP = 5 * 60 * 1000;
const isRealDate = (date) => Date.now() - new Date(date).getTime() > FRESH_STAMP;

/** What one credit is worth, and how much of an order credits may pay. Public. */
export const getCreditSettings = async () => {
  const res = await api.get(ENDPOINTS.CREDITS.SETTINGS, { skipAuth: true });
  const settings = toSettings(res.data?.data || res.data);
  return isRealDate(settings.updatedAt) ? settings : { ...settings, updatedAt: null };
};

/** Admin. Send only what changes: { egpPerCredit } and/or { maxRedeemPercent }. */
export const updateCreditSettings = async (changes) => {
  const res = await api.put(ENDPOINTS.CREDITS.SETTINGS, changes);
  return toSettings(res.data?.data || res.data);
};

/** The signed-in user's credit history, newest first. */
export const getMyTransactions = async (query) => {
  const res = await api.get(ENDPOINTS.CREDITS.MY_TRANSACTIONS, {
    params: historyParams(query),
  });
  return toHistory(res.data);
};

/** Admin. Any user's history, with who they are and their balance. */
export const getUserTransactions = async (userId, query) => {
  const res = await api.get(ENDPOINTS.CREDITS.USER_TRANSACTIONS(userId), {
    params: historyParams(query),
  });
  return toHistory(res.data);
};

/** Admin. A positive amount adds credits, a negative one removes them. */
export const adjustUserCredits = async (userId, { amount, reason }) => {
  const res = await api.post(ENDPOINTS.CREDITS.ADJUST(userId), { amount, reason });
  return { amount: num(res.data?.amount), balance: num(res.data?.balance) };
};
