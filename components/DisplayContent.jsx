"use client";
import React, { useState, useContext, useCallback, useMemo } from "react";
import CardItem from "@/components/CardItem";
import Host from "@/components/cast/Host";
import useHydrated from "@/hooks/client/useHydrated";
import useFilterCategories from "@/hooks/client/useFilterCategories";
import useListFilters from "@/hooks/client/useListFilters";
import useListItems from "@/hooks/client/useListItems";
import ListItem from "@/components/ListItem";
import Filters from "@/components/settings/Filters";
import Pagination from "@/components/settings/Pagination";
import "@/styles/pages/discover.css";
import "@/styles/components/list-item.css";
import "@/styles/components/no-results.css";
import { IoIosClose } from "react-icons/io";
import { MdFilterAltOff } from "react-icons/md";
import { mainContext } from "@/Contexts/mainContext";
import useTranslate from "@/Contexts/useTranslation";
import { FaList } from "react-icons/fa";
import { FaArrowRotateRight } from "react-icons/fa6";
import { IoGrid } from "react-icons/io5";
import SelectOptions from "@/components/dashboard/forms/SelectOptions";
import {
  LIMIT_OPTIONS,
  NO_FILTERS,
  PRICE_MAX,
  PRICE_MIN,
  SORT_OPTIONS,
} from "@/utils/listFilters";

function SkeletonCard() {
  return (
    <div className="skeleton-card">
      <div className="skeleton-image shimmer" />
      <div className="skeleton-content">
        <div className="skeleton-line skeleton-badge shimmer" />
        <div className="skeleton-line skeleton-title shimmer" />
        <div className="skeleton-line skeleton-text shimmer" />
        <div className="skeleton-footer">
          <div className="skeleton-line skeleton-price shimmer" />
          <div className="skeleton-line skeleton-btn shimmer" />
        </div>
      </div>
    </div>
  );
}

function SkeletonList() {
  return (
    <div className="skeleton-list-item">
      <div className="skeleton-image shimmer" style={{ width: "150px", height: "100px", borderRadius: "12px", minWidth: "150px" }} />
      <div className="skeleton-content" style={{ flex: 1, display: "flex", flexDirection: "column", gap: "10px" }}>
        <div className="skeleton-line skeleton-title shimmer" style={{ width: "45%" }} />
        <div className="skeleton-line skeleton-text shimmer" style={{ width: "75%" }} />
        <div className="skeleton-line skeleton-price shimmer" style={{ width: "30%" }} />
      </div>
    </div>
  );
}

// what an empty list means, per section, when no filter is narrowing it
const EMPTY_COPY = {
  product: {
    EN: ["New pieces are on the way", "Our artisans are preparing the next pieces. Check back soon."],
    AR: ["قطع جديدة في الطريق", "الحرفيين بيجهزوا القطع الجاية. ارجع لنا قريب."],
  },
  place: {
    EN: ["No places here yet", "We're adding new places every week."],
    AR: ["لا توجد أماكن هنا بعد", "بنضيف أماكن جديدة كل أسبوع."],
  },
  night: {
    EN: ["No nights planned yet", "New nights are being prepared. Check back soon."],
    AR: ["لا توجد ليالي بعد", "بنجهز ليالي جديدة. ارجع لنا قريب."],
  },
  event: {
    EN: ["No upcoming events", "New events are announced regularly. Check back soon."],
    AR: ["لا توجد فعاليات قادمة", "بنعلن عن فعاليات جديدة باستمرار. ارجع لنا قريب."],
  },
};

/** The list couldn't be loaded: not the same as an empty one. */
function LoadFailedCard({ locale, onRetry }) {
  const AR = locale === "AR";
  return (
    <div className="nr-card" role="alert">
      <div className="nr-art" aria-hidden="true">
        <span className="nr-halo" />
        <Host spot="loadFailed" />
      </div>
      <h3 className="nr-title">{AR ? "معرفناش نحمّل القايمة" : "We couldn't load the list"}</h3>
      <p className="nr-desc">
        {AR
          ? "حصلت مشكلة في الطريق. اتأكد من النت وجرّب تاني."
          : "Something went wrong on the way. Check your connection and try again."}
      </p>
      <button type="button" className="nr-reset" onClick={onRetry}>
        <FaArrowRotateRight aria-hidden="true" />
        {AR ? "جرّب تاني" : "Try again"}
      </button>
    </div>
  );
}

/**
 * Empty results. With filters on: say so, offer each filter as a one-tap
 * removal, and a clear-all. Without filters: a short "coming soon" line.
 */
function NoResultsFoundCard({ locale, type, activeFilters = [], onResetFilters }) {
  const AR = locale === "AR";
  const filtered = activeFilters.length > 0;
  const [title, desc] = filtered
    ? AR
      ? ["مفيش نتائج للفلاتر دي", "جرّب تشيل فلتر أو أكتر، أو امسحهم كلهم وابدأ من الأول."]
      : ["Nothing matches these filters", "Try removing a filter or two, or clear them all and start fresh."]
    : (EMPTY_COPY[type] || EMPTY_COPY.place)[AR ? "AR" : "EN"];

  return (
    <div className="nr-card" role="status">
      <div className="nr-art" aria-hidden="true">
        <span className="nr-halo" />
        <Host spot={type === "product" ? "noProducts" : "noResults"} />
      </div>
      <h3 className="nr-title">{title}</h3>
      <p className="nr-desc">{desc}</p>

      {filtered && (
        <>
          <div className="nr-chips">
            {activeFilters.map((f) => (
              <button
                key={f.key}
                type="button"
                className="nr-chip"
                onClick={f.onRemove}
                aria-label={`${AR ? "إزالة" : "Remove"} ${f.label}`}
              >
                {f.label}
                <IoIosClose aria-hidden="true" />
              </button>
            ))}
          </div>
          <button type="button" className="nr-reset" onClick={onResetFilters}>
            <MdFilterAltOff aria-hidden="true" />
            {AR ? "امسح كل الفلاتر" : "Clear all filters"}
          </button>
        </>
      )}
    </div>
  );
}

const getSortOptions = (locale, type) =>
  (SORT_OPTIONS[type] || SORT_OPTIONS.product).map((option) => ({
    id: option.value,
    name: option[locale] || option.EN,
  }));

const limitOptions = LIMIT_OPTIONS.map((n) => ({ id: n, name: String(n) }));

export default function DisplayContent({
  type,
  isSharedData = false,
  shared,
  // Hide sorting / limit / "Selected Filters" and keep only the grid/list
  // toggle (full width). Used when there are only a few items to show.
  compactToolbar = false,
}) {
  const { screenSize, locale, governorates } = useContext(mainContext);
  const t = useTranslate();
  const [openFilters, setOpenFilters] = useState(false);

  // what is on, read from the address: the only place it is kept
  const [filters, changeFilters] = useListFilters(type, Boolean(shared));
  const { page, limit, sort, stock, minPrice, maxPrice, category, subCategory } = filters;
  const { cats, loading: catsLoading } = useFilterCategories(type, locale);

  const goToPage = useCallback((n) => changeFilters({ page: n }), [changeFilters]);
  const { items, total, loading, failed, retry } = useListItems(
    {
      type,
      locale,
      page,
      limit,
      sort,
      stock,
      minPrice,
      maxPrice,
      category,
      subCategory,
      governorateId: shared || filters.governorateId,
    },
    goToPage,
  );

  // grid / list: the saved choice is read once hydrated (the server always
  // renders the grid), and saved when the visitor switches
  const hydrated = useHydrated();
  const [viewModeChoice, setViewModeChoice] = useState(null);
  const savedViewMode = useMemo(
    () => (hydrated ? localStorage.getItem("marketplace_viewMode") || "grid" : "grid"),
    [hydrated],
  );
  const viewMode = viewModeChoice || savedViewMode;
  const setViewMode = (mode) => {
    setViewModeChoice(mode);
    localStorage.setItem("marketplace_viewMode", mode);
  };
  const isProduct = type === "product";
  const isPlace = type === "place";
  const isNight = type === "night";
  const isEvent = type === "event";

  // every filter that is on, with a name to show and a way to take it off
  const forms = t.dashboard.forms;
  const cat = cats.find((c) => c.id === category);
  const sub = cats.flatMap((c) => c.subs).find((s) => s.id === subCategory);
  const governorate = governorates.find((g) => g.id === filters.governorateId);
  const named = (title, name) => (name ? `${title}: ${name}` : title);
  const activeFilters = [
    stock && {
      key: "stock",
      label: named(
        t.marketplace.availability,
        stock === "in" ? t.marketplace.in_stock : t.marketplace.out_of_stock,
      ),
      off: { stock: null },
    },
    (minPrice !== PRICE_MIN || maxPrice !== PRICE_MAX) && {
      key: "price",
      label: named(forms.price, `${minPrice} - ${maxPrice}`),
      off: { minPrice: PRICE_MIN, maxPrice: PRICE_MAX },
    },
    category && {
      key: "category",
      label: named(forms.category, cat?.name || filters.catLabel),
      off: { category: null, catLabel: null, subCategory: null, subCatLabel: null },
    },
    subCategory && {
      key: "subCategory",
      label: named(forms.subCategory, sub?.name || filters.subCatLabel),
      off: { subCategory: null, subCatLabel: null },
    },
    filters.governorateId && {
      key: "governorate",
      label: named(
        forms.governorate,
        governorate?.translations?.[locale]?.name || governorate?.name,
      ),
      off: { governorateId: null },
    },
  ]
    .filter(Boolean)
    .map(({ off, ...filter }) => ({ ...filter, onRemove: () => changeFilters(off) }));
  const hasActiveFilters = activeFilters.length > 0;
  const resetFilters = () => changeFilters(NO_FILTERS);

  const handlePageChange = ({ selected }) => {
    goToPage(selected + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const sortOptions = getSortOptions(locale, type);
  const selectedSort = sortOptions.find((o) => o.id === sort) || null;
  const selectedLimit = limitOptions.find((o) => o.id === limit) || null;
  const pageCount = Math.ceil(total / limit);

  return (
    <div className="fluid-container big-holder">
      {type !== "gov" && (
        <Filters
          filters={filters}
          onChange={changeFilters}
          onReset={resetFilters}
          hasActive={hasActiveFilters}
          showAvailability={isProduct}
          cats={cats}
          loading={catsLoading}
          screenSize={screenSize}
          active={openFilters}
          setActive={setOpenFilters}
        />
      )}

      <div className="holder">
        {(isProduct || isPlace || isNight || isEvent) && (
          <div className={`sort-bar${compactToolbar ? " sort-bar--compact" : ""}`}>
            <div className="sort-bar-left">
              <div className="view-toggle">
                <button
                  className={`view-btn ${viewMode === "grid" ? "active" : ""}`}
                  onClick={() => setViewMode("grid")}
                  title={t.marketplace.grid_view}
                  aria-label={t.marketplace.grid_view}
                >
                  <IoGrid />
                </button>
                <button
                  className={`view-btn ${viewMode === "list" ? "active" : ""}`}
                  onClick={() => setViewMode("list")}
                  title={t.marketplace.list_view}
                  aria-label={t.marketplace.list_view}
                >
                  <FaList />
                </button>
              </div>
            </div>
            {!compactToolbar && (
            <div className="sort-bar-right">
              <SelectOptions
                className="marketplace-sort-select marketplace-limit-select"
                options={limitOptions}
                value={selectedLimit}
                onChange={(opt) => changeFilters({ limit: opt.id })}
                placeholder={t.marketplace.per_page}
                valuePrefix={`${t.marketplace.per_page}: `}
              />

              <SelectOptions
                className="marketplace-sort-select"
                options={sortOptions}
                value={selectedSort}
                onChange={(opt) => changeFilters({ sort: opt.id })}
                placeholder={t.marketplace.sort_by}
                valuePrefix={`${t.marketplace.sort_by}: `}
              />
            </div>
            )}
          </div>
        )}

        {type !== "gov" && !compactToolbar && (screenSize !== "large" || hasActiveFilters) && (
          <div className="selected-filters">
            <strong
              onClick={() => screenSize !== "large" && setOpenFilters(true)}
              className={screenSize !== "large" ? "main-button" : ""}
            >
              {t.marketplace.selected_filters}
            </strong>

            {activeFilters.map((filter) => (
              <p key={filter.key} onClick={filter.onRemove}>
                {filter.label}
                <IoIosClose className="remove" />
              </p>
            ))}
          </div>
        )}

        {loading ? (
          viewMode === "list" ? (
            <div className="list-holder">
              {[1, 2, 3, 4].map((n) => (
                <SkeletonList key={n} />
              ))}
            </div>
          ) : (
            <div className="grid-holder">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <SkeletonCard key={n} />
              ))}
            </div>
          )
        ) : failed ? (
          <LoadFailedCard locale={locale} onRetry={retry} />
        ) : items.length === 0 ? (
          <NoResultsFoundCard
            locale={locale}
            type={type}
            activeFilters={activeFilters}
            onResetFilters={resetFilters}
          />
        ) : viewMode === "list" && (isProduct || isPlace || isNight || isEvent) ? (
          <div className="list-holder">
            {items.map((item) => (
              <ListItem key={item.id} item={item} type={type} />
            ))}
          </div>
        ) : (
          <div className="grid-holder">
            {items.map((item) => (
              <CardItem key={item.id} item={item} type={type} />
            ))}
          </div>
        )}

        {pageCount > 1 && (
          <Pagination
            pageCount={pageCount}
            screenSize={screenSize}
            onPageChange={handlePageChange}
            forcePage={Math.min(page, pageCount) - 1}
          />
        )}
      </div>
    </div>
  );
}
