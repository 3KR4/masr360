"use client";
import React, { useContext, useEffect, useState } from "react";
import Slider from "@mui/material/Slider";
import { IoIosClose } from "react-icons/io";
import { FaAngleDown } from "react-icons/fa6";
import "@/styles/components/filters.css";
import useTranslate from "@/Contexts/useTranslation";
import { mainContext } from "@/Contexts/mainContext";
import { getAll as getCategories } from "@/services/categories/categories.service";

export const PRICE_MIN = 0;
export const PRICE_MAX = 10000;
const PRICE_STEP = 50;

const AVAILABILITY = [null, "inStock", "outOfStock"];

const localName = (cat, locale) =>
  cat?.translations?.[locale]?.name ||
  cat?.translations?.[String(locale).toLowerCase()]?.name ||
  cat?.name ||
  "";

const clampPrice = (n) =>
  Math.min(PRICE_MAX, Math.max(PRICE_MIN, Math.round(Number(n) || 0)));

/** parent categories (with their sub categories) of one type, localized */
function useFilterCategories(type, locale) {
  const [state, setState] = useState({ key: null, cats: [] });
  const key = `${type}-${locale}`;

  useEffect(() => {
    let alive = true;
    getCategories({ type, lang: locale })
      .then((res) => {
        const raw = [res?.data?.data?.data, res?.data?.data, res?.data].find(
          Array.isArray,
        );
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

/**
 * Price range: the slider and the two fields move a local draft; the filter
 * (and so the request) only changes when the thumb is let go, or a field is
 * left / Enter is pressed.
 */
function PriceFilter({ value, onCommit, t, currency }) {
  const [draft, setDraft] = useState(value);
  // follow the filter when it changes from outside (reset, chip removed)
  const [seen, setSeen] = useState(value);
  if (seen !== value) {
    setSeen(value);
    setDraft(value);
  }

  const commit = (next) => {
    let [lo, hi] = next.map(clampPrice);
    if (lo > hi) [lo, hi] = [hi, lo];
    setDraft([lo, hi]);
    if (lo !== value[0] || hi !== value[1]) onCommit([lo, hi]);
  };

  const field = (i, label) => (
    <label className="fx-price-field">
      <small>{label}</small>
      <input
        type="number"
        inputMode="numeric"
        min={PRICE_MIN}
        max={PRICE_MAX}
        step={PRICE_STEP}
        value={draft[i]}
        onChange={(e) => {
          const next = [...draft];
          next[i] = e.target.value === "" ? "" : Number(e.target.value);
          setDraft(next);
        }}
        onBlur={() => commit(draft)}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      />
      <em>{currency}</em>
    </label>
  );

  return (
    <>
      <div className="fx-price-fields">
        {field(0, t.marketplace.min)}
        <span className="fx-price-dash" aria-hidden="true" />
        {field(1, t.marketplace.max)}
      </div>
      <Slider
        className="fx-slider"
        value={draft.map(clampPrice)}
        min={PRICE_MIN}
        max={PRICE_MAX}
        step={PRICE_STEP}
        disableSwap
        onChange={(_, next) => setDraft(next)}
        onChangeCommitted={(_, next) => commit(next)}
        getAriaLabel={(i) => (i === 0 ? t.marketplace.min : t.marketplace.max)}
      />
    </>
  );
}

const Filters = ({
  availability,
  priceRange,
  selectedCategory,
  setAvailability,
  setPriceRange,
  setSelectedCategory,
  showAvailability,
  catsType,
  screenSize,
  active,
  setActive,
  hasActive = false,
  onReset,
}) => {
  const t = useTranslate();
  const { locale } = useContext(mainContext);
  const AR = locale === "AR";
  const currency = AR ? "ج.م" : "L.E";
  const categoryType = catsType === "gov" ? "place" : catsType;
  const { cats, loading } = useFilterCategories(categoryType, locale);
  const isDrawer = screenSize !== "large";

  // a category arriving by link (?category=…) without its label: fill it in
  useEffect(() => {
    if (!cats.length) return;
    setSelectedCategory((prev) => {
      if (!prev.catId || prev.catLabel) return prev;
      const found = cats.find((c) => c.id === prev.catId);
      return found ? { ...prev, catLabel: found.name } : prev;
    });
  }, [cats, setSelectedCategory]);

  const pickCategory = (cat, sub = null) =>
    setSelectedCategory((prev) => {
      if (!sub) {
        const off = prev.catId === cat.id;
        return {
          catId: off ? null : cat.id,
          catLabel: off ? null : cat.name,
          subCatId: null,
          subCatLabel: null,
        };
      }
      const off = prev.subCatId === sub.id;
      return {
        catId: cat.id,
        catLabel: cat.name,
        subCatId: off ? null : sub.id,
        subCatLabel: off ? null : sub.name,
      };
    });

  const availabilityLabel = (status) =>
    status === "inStock"
      ? t.marketplace.in_stock
      : status === "outOfStock"
        ? t.marketplace.out_of_stock
        : AR
          ? "الكل"
          : "All";

  return (
    <aside
      className={`filters side-filter-nav fx ${active ? "active" : ""}`}
      aria-label={AR ? "الفلاتر" : "Filters"}
    >
      <div className="fx-head">
        <h3>{AR ? "الفلاتر" : "Filters"}</h3>
        {hasActive && onReset && (
          <button type="button" className="fx-reset" onClick={onReset}>
            {AR ? "مسح الكل" : "Clear all"}
          </button>
        )}
        {isDrawer && (
          <button
            type="button"
            className="fx-close"
            onClick={() => setActive(false)}
            aria-label={AR ? "إغلاق" : "Close"}
          >
            <IoIosClose />
          </button>
        )}
      </div>

      <div className="fx-body">
        {showAvailability && (
          <section className="fx-sec">
            <h4>{t.marketplace.filter_by_availability}</h4>
            <div className="fx-seg" role="radiogroup">
              {AVAILABILITY.map((status) => (
                <button
                  key={status || "all"}
                  type="button"
                  role="radio"
                  aria-checked={availability === status}
                  className={availability === status ? "is-on" : ""}
                  onClick={() => setAvailability(status)}
                >
                  {availabilityLabel(status)}
                </button>
              ))}
            </div>
          </section>
        )}

        {showAvailability && (
          <section className="fx-sec">
            <h4>{t.marketplace.filter_by_price}</h4>
            <PriceFilter
              value={priceRange}
              onCommit={setPriceRange}
              t={t}
              currency={currency}
            />
          </section>
        )}

        <section className="fx-sec">
          <h4>{t.marketplace.filter_by_categories}</h4>
          {loading ? (
            <div className="fx-cats" aria-busy="true">
              {[0, 1, 2, 3, 4].map((i) => (
                <span key={i} className="fx-cat fx-skel" />
              ))}
            </div>
          ) : (
            <ul className="fx-cats">
              {cats.map((cat) => {
                const on = selectedCategory.catId === cat.id;
                const open = on && cat.subs.length > 0;
                return (
                  <li key={cat.id} className={open ? "is-open" : ""}>
                    <button
                      type="button"
                      className={`fx-cat${on ? " is-on" : ""}`}
                      aria-pressed={on}
                      aria-expanded={cat.subs.length ? open : undefined}
                      onClick={() => pickCategory(cat)}
                    >
                      <span className="fx-cat-ico" aria-hidden="true">
                        {cat.icon || "•"}
                      </span>
                      <span className="fx-cat-name">{cat.name}</span>
                      {cat.subs.length > 0 && (
                        <FaAngleDown className="fx-caret" aria-hidden="true" />
                      )}
                    </button>
                    {cat.subs.length > 0 && (
                      <div className="fx-subs" inert={!open}>
                        <div className="fx-subs-inner">
                          {cat.subs.map((sub) => (
                            <button
                              key={sub.id}
                              type="button"
                              className={`fx-sub${
                                selectedCategory.subCatId === sub.id ? " is-on" : ""
                              }`}
                              aria-pressed={selectedCategory.subCatId === sub.id}
                              onClick={() => pickCategory(cat, sub)}
                            >
                              {sub.icon && <span aria-hidden="true">{sub.icon}</span>}
                              {sub.name}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {isDrawer && (
        <div className="fx-foot">
          <button
            type="button"
            className="fx-done"
            onClick={() => setActive(false)}
          >
            {AR ? "عرض النتائج" : "Show results"}
          </button>
        </div>
      )}
    </aside>
  );
};

export default Filters;
