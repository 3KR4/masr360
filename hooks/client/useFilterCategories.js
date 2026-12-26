"use client";
import { useEffect, useState } from "react";
import { getAll as getCategories } from "@/services/categories/categories.service";

const localName = (cat, locale) =>
  cat?.translations?.[locale]?.name ||
  cat?.translations?.[String(locale).toLowerCase()]?.name ||
  cat?.name ||
  "";

/** Parent categories (with their sub categories) of one type, localized. */
export default function useFilterCategories(type, locale) {
  const [state, setState] = useState({ key: null, cats: [] });
  const key = `${type}-${locale}`;

  useEffect(() => {
    if (type === "gov") return undefined; // governorates have no filters
    let alive = true;
    getCategories({ type, lang: locale })
      .then((res) => {
        const raw = [res?.data?.data?.data, res?.data?.data, res?.data].find(Array.isArray);
        const cats = (raw || [])
          .filter((cat) => !cat.parent)
          .map((cat) => ({
            id: cat._id || cat.id,
            name: localName(cat, locale),
            icon: cat.icon || "",
            subs: (cat.subCategories || []).map((sub) => ({
              id: sub._id || sub.id,
              name: localName(sub, locale),
              icon: sub.icon || "",
            })),
          }));
        if (alive) setState({ key, cats });
      })
      .catch((err) => {
        console.error("Failed to load category filters:", err);
        if (alive) setState({ key, cats: [] });
      });
    return () => {
      alive = false;
    };
  }, [type, locale, key]);

  return { cats: state.cats, loading: state.key !== key };
}
