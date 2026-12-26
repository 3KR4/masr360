// The filters of the list pages (marketplace, places, nights, events) and how
// they are written in the address. Used by hooks/client/useListFilters.
import { isObjectId } from "@/utils/credits";

export const PRICE_MIN = 0;
export const PRICE_MAX = 10000;
export const LIMIT_OPTIONS = [12, 24, 48, 96];

const NEWEST = { value: "createdAt,desc", EN: "Newest", AR: "الأحدث" };
const TOP_RATED = { value: "avgRating,desc", EN: "Top Rated", AR: "الأعلى تقييماً" };
const BY_NAME = [
  { value: "name,asc", EN: "Name: A to Z", AR: "الاسم: أ - ي" },
  { value: "name,desc", EN: "Name: Z to A", AR: "الاسم: ي - أ" },
];

/** What each list can be sorted by. The first one is the default. */
export const SORT_OPTIONS = {
  product: [
    NEWEST,
    { value: "price,asc", EN: "Price: Low to High", AR: "السعر: من الأقل للأعلى" },
    { value: "price,desc", EN: "Price: High to Low", AR: "السعر: من الأعلى للأقل" },
    TOP_RATED,
  ],
  place: [NEWEST, ...BY_NAME],
  night: [NEWEST, TOP_RATED, ...BY_NAME],
  event: [
    NEWEST,
    { value: "startDate,asc", EN: "Start Date: Soonest", AR: "تاريخ البدء: الأقرب" },
    ...BY_NAME,
  ],
  gov: [NEWEST],
};

/** Every filter off. `page`, `limit` and `sort` are not filters: they stay. */
export const NO_FILTERS = {
  stock: null,
  minPrice: PRICE_MIN,
  maxPrice: PRICE_MAX,
  category: null,
  catLabel: null,
  subCategory: null,
  subCatLabel: null,
  governorateId: null,
};

export const clampPrice = (n) =>
  Math.min(PRICE_MAX, Math.max(PRICE_MIN, Math.round(Number(n) || 0)));

/**
 * Reads an address. Anything it can't use (a page of 0, a sort of another list,
 * a broken id…) counts as not there, so it can never empty the list.
 */
export const readFilters = (params, type) => {
  const isProduct = type === "product";
  const id = (key) => (isObjectId(params.get(key)) ? params.get(key) : null);
  const price = (key, otherwise) =>
    params.get(key) && Number.isFinite(Number(params.get(key)))
      ? clampPrice(params.get(key))
      : otherwise;
  const page = Number(params.get("page"));
  const limit = Number(params.get("limit"));
  const sort = params.get("sort");
  const sorts = SORT_OPTIONS[type] || SORT_OPTIONS.product;
  const stock = params.get("stock");
  const prices = [price("minPrice", PRICE_MIN), price("maxPrice", PRICE_MAX)].sort((a, b) => a - b);
  const category = id("category") || id("cat");
  const subCategory = id("subCategory");

  return {
    page: Number.isInteger(page) && page > 0 ? page : 1,
    limit: LIMIT_OPTIONS.includes(limit) ? limit : LIMIT_OPTIONS[0],
    sort: sorts.some((option) => option.value === sort) ? sort : sorts[0].value,
    ...NO_FILTERS,
    ...(isProduct && {
      stock: stock === "in" || stock === "out" ? stock : null,
      minPrice: prices[0],
      maxPrice: prices[1],
    }),
    category,
    // the names come with the link, for as long as the categories are loading
    catLabel: category && params.get("catLabel"),
    subCategory,
    subCatLabel: subCategory && params.get("subCatLabel"),
    governorateId: isProduct ? null : id("governorateId"),
  };
};

// everything written here now or by older versions of the site
const OUR_KEYS = [
  "lang",
  "cat",
  "stock",
  "minPrice",
  "maxPrice",
  "category",
  "catLabel",
  "subCategory",
  "subCatLabel",
  "governorateId",
  "sort",
  "limit",
  "page",
];

/**
 * The address for these filters: only what is really on, so no filters means a
 * clean address. Values that belong to others (utm_source…) are kept.
 */
export const writeFilters = (params, filters, type) => {
  const next = new URLSearchParams(params);
  OUR_KEYS.forEach((key) => next.delete(key));
  const defaults = readFilters(new URLSearchParams(), type);
  OUR_KEYS.forEach((key) => {
    const value = filters[key] ?? null;
    if (value !== null && value !== defaults[key]) next.set(key, String(value));
  });
  return next.toString();
};
