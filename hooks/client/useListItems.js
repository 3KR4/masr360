"use client";
import { useEffect, useState } from "react";
import { getAll as getProducts } from "@/services/porducts/products.service";
import { getAll as getGovernorates } from "@/services/govenorates/govenorates.service";
import { getAll as getPlaces } from "@/services/places/places.service";
import { getAll as getNights } from "@/services/nights/nights.service";
import { getAll as getEvents } from "@/services/events/events.service";
import { normalizeProduct } from "@/services/normalizers/productNormalizer";
import { PRICE_MAX, PRICE_MIN } from "@/utils/listFilters";

const RETRY_AFTER = 900;
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

// no answer, a server error or "too many requests": a moment later it may work
const mayPass = (err) => {
  const status = err?.response?.status;
  return !status || status >= 500 || status === 429;
};

const fetchList = async ({ type, locale, ...f }) => {
  const { page, limit, sort } = f;
  const governorate = f.governorateId || "";
  const category = f.category || "";
  const subCategory = f.subCategory || "";

  if (type === "gov") {
    const res = await getGovernorates("", page, limit, locale);
    return { items: res.governorates, total: res.totalCount };
  }
  if (type === "place") {
    const res = await getPlaces("", page, limit, locale, sort, governorate, category, subCategory);
    return { items: res.places, total: res.totalCount };
  }
  if (type === "night") {
    const res = await getNights("", page, limit, locale, sort, governorate, category, subCategory);
    return { items: res.nights, total: res.totalCount };
  }
  if (type === "event") {
    const res = await getEvents("", page, limit, locale, sort, governorate);
    return { items: res.events, total: res.totalCount };
  }
  const res = await getProducts({
    page,
    limit,
    sort,
    lang: locale,
    stock: f.stock || undefined,
    // as text: a price of 0 has to be sent too
    minPrice: f.minPrice > PRICE_MIN ? String(f.minPrice) : undefined,
    maxPrice: f.maxPrice < PRICE_MAX ? String(f.maxPrice) : undefined,
    category: category || undefined,
    subCategory: subCategory || undefined,
  });
  return { items: res.products.map(normalizeProduct), total: res.totalCount };
};

/**
 * One page of a list. Every answer is kept with the question it belongs to, so
 * a slow answer to an earlier filter is dropped, and "nothing found" is only
 * said when the API said it (`failed` is something else).
 *
 * `onPage(n)` is called when the page asked for is past the last one.
 */
export default function useListItems(request, onPage) {
  const key = JSON.stringify(request);
  const [attempt, setAttempt] = useState(0);
  const [answer, setAnswer] = useState({ to: null, items: [], total: 0, failed: false });
  const question = `${attempt} ${key}`;

  useEffect(() => {
    let alive = true;
    const asked = JSON.parse(key);

    fetchList(asked)
      .catch(async (err) => {
        if (mayPass(err)) await wait(RETRY_AFTER);
        if (!alive || !mayPass(err)) throw err;
        return fetchList(asked);
      })
      .then(
        ({ items, total }) => {
          if (!alive) return;
          if (!items.length && asked.page > 1) {
            onPage(Math.max(1, Math.min(asked.page - 1, Math.ceil(total / asked.limit))));
            return;
          }
          setAnswer({ to: question, items, total, failed: false });
        },
        (err) => {
          if (!alive) return;
          console.error("Failed to fetch data:", err);
          setAnswer({ to: question, items: [], total: 0, failed: true });
        },
      );

    return () => {
      alive = false;
    };
  }, [key, question, onPage]);

  return {
    items: answer.items,
    total: answer.total,
    failed: answer.failed,
    loading: answer.to !== question,
    retry: () => setAttempt((n) => n + 1),
  };
}
