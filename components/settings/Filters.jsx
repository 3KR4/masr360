"use client";
import React, { useContext, useMemo, useState } from "react";
import Slider from "@mui/material/Slider";
import { IoIosClose } from "react-icons/io";
import { FaAngleDown } from "react-icons/fa6";
import "@/styles/components/filters.css";
import useTranslate from "@/Contexts/useTranslation";
import { mainContext } from "@/Contexts/mainContext";
import { PRICE_MAX, PRICE_MIN, clampPrice } from "@/utils/listFilters";

const PRICE_STEP = 50;

const AVAILABILITY = [null, "in", "out"];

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

/**
 * The filters panel. It shows `filters` and asks for changes with
 * `onChange({ stock: "in" })`; see hooks/client/useListFilters.
 */
const Filters = ({
  filters,
  onChange,
  onReset,
  hasActive = false,
  showAvailability,
  cats,
  loading,
  screenSize,
  active,
  setActive,
}) => {
  const t = useTranslate();
  const { locale } = useContext(mainContext);
  const AR = locale === "AR";
  const currency = AR ? "ج.م" : "L.E";
  const isDrawer = screenSize !== "large";
  const { stock, minPrice, maxPrice, category, subCategory } = filters;
  const priceRange = useMemo(() => [minPrice, maxPrice], [minPrice, maxPrice]);

  // pressing the one that is on turns it off
  const pickCategory = (cat, sub = null) => {
    const on = sub ? subCategory !== sub.id : category !== cat.id;
    const keepCat = Boolean(sub) || on;
    const keepSub = Boolean(sub) && on;
    onChange({
      category: keepCat ? cat.id : null,
      catLabel: keepCat ? cat.name : null,
      subCategory: keepSub ? sub.id : null,
      subCatLabel: keepSub ? sub.name : null,
    });
  };

  const availabilityLabel = (status) =>
    status === "in"
      ? t.marketplace.in_stock
      : status === "out"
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
                  aria-checked={stock === status}
                  className={stock === status ? "is-on" : ""}
                  onClick={() => onChange({ stock: status })}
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
              onCommit={([min, max]) => onChange({ minPrice: min, maxPrice: max })}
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
                const on = category === cat.id;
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
                                subCategory === sub.id ? " is-on" : ""
                              }`}
                              aria-pressed={subCategory === sub.id}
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
