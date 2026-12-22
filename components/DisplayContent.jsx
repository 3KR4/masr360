"use client";
import React, { useState, useEffect, useContext, useCallback, useMemo } from "react";
import CardItem from "@/components/CardItem";
import Image from "@/components/ui/AppImage";
import useHydrated from "@/hooks/client/useHydrated";
import ListItem from "@/components/ListItem";
import Filters from "@/components/settings/Filters";
import Pagination from "@/components/settings/Pagination";
import "@/styles/pages/discover.css";
import "@/styles/components/list-item.css";
import "@/styles/components/no-results.css";
import { IoIosClose } from "react-icons/io";
import { MdFilterAltOff } from "react-icons/md";
import { mainContext } from "@/Contexts/mainContext";
import { getAll as getProducts } from "@/services/porducts/products.service";
import { getAll as getGovernorates } from "@/services/govenorates/govenorates.service";
import { getAll as getPlaces } from "@/services/places/places.service";
import { getAll as getNights } from "@/services/nights/nights.service";
import { getAll as getEvents } from "@/services/events/events.service";
import { normalizeProduct } from "@/services/normalizers/productNormalizer";
import useTranslate from "@/Contexts/useTranslation";
import { FaList } from "react-icons/fa";
import { IoGrid } from "react-icons/io5";
import SelectOptions from "@/components/dashboard/forms/SelectOptions";
import { useRouter, useSearchParams } from "next/navigation";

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
        <Image
          src="/brand/mascot/falcon-thinking.webp"
          alt=""
          width={160}
          height={160}
          className="nr-mascot"
        />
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

const PRODUCT_SORT_OPTIONS = [
  { value: "createdAt,desc", labelEn: "Newest", labelAr: "الأحدث" },
  { value: "price,asc", labelEn: "Price: Low to High", labelAr: "السعر: من الأقل للأعلى" },
  { value: "price,desc", labelEn: "Price: High to Low", labelAr: "السعر: من الأعلى للأقل" },
  { value: "avgRating,desc", labelEn: "Top Rated", labelAr: "الأعلى تقييماً" },
];

const PLACE_SORT_OPTIONS = [
  { value: "createdAt,desc", labelEn: "Newest", labelAr: "الأحدث" },
  { value: "name,asc", labelEn: "Name: A to Z", labelAr: "الاسم: أ - ي" },
  { value: "name,desc", labelEn: "Name: Z to A", labelAr: "الاسم: ي - أ" },
];

const NIGHT_SORT_OPTIONS = [
  { value: "createdAt,desc", labelEn: "Newest", labelAr: "الأحدث" },
  { value: "avgRating,desc", labelEn: "Top Rated", labelAr: "الأعلى تقييماً" },
  { value: "name,asc", labelEn: "Name: A to Z", labelAr: "الاسم: أ - ي" },
  { value: "name,desc", labelEn: "Name: Z to A", labelAr: "الاسم: ي - أ" },
];

const EVENT_SORT_OPTIONS = [
  { value: "createdAt,desc", labelEn: "Newest", labelAr: "الأحدث" },
  { value: "startDate,asc", labelEn: "Start Date: Soonest", labelAr: "تاريخ البدء: الأقرب" },
  { value: "name,asc", labelEn: "Name: A to Z", labelAr: "الاسم: أ - ي" },
  { value: "name,desc", labelEn: "Name: Z to A", labelAr: "الاسم: ي - أ" },
];

const LIMIT_OPTIONS = [12, 24, 48, 96];

const getSortOptions = (locale, type) => {
  const list =
    type === "place"
      ? PLACE_SORT_OPTIONS
      : type === "night"
        ? NIGHT_SORT_OPTIONS
        : type === "event"
          ? EVENT_SORT_OPTIONS
          : PRODUCT_SORT_OPTIONS;
  return list.map((opt) => ({
    id: opt.value,
    name: locale === "AR" ? opt.labelAr : opt.labelEn,
  }));
};

const getLimitOptions = () =>
  LIMIT_OPTIONS.map((n) => ({ id: n, name: String(n) }));

export default function DisplayContent({
  type,
  isSharedData = false,
  shared,
  // Hide sorting / limit / "Selected Filters" and keep only the grid/list
  // toggle (full width). Used when there are only a few items to show.
  compactToolbar = false,
}) {
  const { screenSize, locale } = useContext(mainContext);
  const t = useTranslate();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [data, setData] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [openFilters, setOpenFilters] = useState(false);

  const [page, setPage] = useState(() => Number(searchParams.get("page")) || 1);
  const [limit, setLimit] = useState(() => Number(searchParams.get("limit")) || 12);
  const [sortBy, setSortBy] = useState(() => searchParams.get("sort") || "createdAt,desc");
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
  const [availability, setAvailability] = useState(() => {
    const stock = searchParams.get("stock");
    if (stock === "in") return "inStock";
    if (stock === "out") return "outOfStock";
    return null;
  });
  const [priceRange, setPriceRange] = useState(() => {
    const min = Number(searchParams.get("minPrice")) || 0;
    const max = Number(searchParams.get("maxPrice")) || 10000;
    return [min, max];
  });
  const [selectedCategory, setSelectedCategory] = useState(() => ({
    catId: searchParams.get("category") || searchParams.get("cat") || null,
    subCatId: searchParams.get("subCategory") || null,
    catLabel: searchParams.get("catLabel") || null,
    subCatLabel: searchParams.get("subCatLabel") || null,
  }));
  // a category picked from outside (the header menu) while this page is open:
  // the URL changes but the state above was only read once, so follow it
  const urlCatId = searchParams.get("category") || searchParams.get("cat") || null;
  const [seenUrlCatId, setSeenUrlCatId] = useState(urlCatId);
  if (urlCatId !== seenUrlCatId) {
    setSeenUrlCatId(urlCatId);
    if (urlCatId && urlCatId !== selectedCategory.catId) {
      setSelectedCategory({
        catId: urlCatId,
        subCatId: null,
        catLabel: searchParams.get("catLabel") || null,
        subCatLabel: null,
      });
    }
  }
  const isProduct = type === "product";
  const isGov = type === "gov";
  const isPlace = type === "place";
  const isNight = type === "night";
  const isEvent = type === "event";

  const activeGovernorate =
    isPlace || isNight || isEvent ? shared || searchParams.get("governorateId") || "" : "";

  const buildUrlParams = useCallback(() => {
    const params = new URLSearchParams();
    params.set("lang", locale);
    params.set("page", String(page));
    params.set("limit", String(limit));
    params.set("sort", sortBy);
    if (isProduct && availability === "inStock") params.set("stock", "in");
    if (isProduct && availability === "outOfStock") params.set("stock", "out");
    if (isProduct && priceRange[0] !== 0) params.set("minPrice", String(priceRange[0]));
    if (isProduct && priceRange[1] !== 10000) params.set("maxPrice", String(priceRange[1]));
    if (selectedCategory.catId) params.set("category", selectedCategory.catId);
    if (selectedCategory.subCatId) params.set("subCategory", selectedCategory.subCatId);
    if (selectedCategory.catLabel) params.set("catLabel", selectedCategory.catLabel);
    if (selectedCategory.subCatLabel) params.set("subCatLabel", selectedCategory.subCatLabel);
    if (activeGovernorate) params.set("governorateId", activeGovernorate);
    return params.toString();
  }, [page, limit, sortBy, availability, priceRange, selectedCategory, locale, isProduct, activeGovernorate]);

  useEffect(() => {
    if (isGov) return;
    const qs = buildUrlParams();
    router.replace(`?${qs}`, { scroll: false });
  }, [buildUrlParams, router, isGov]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      if (isGov) {
        const result = await getGovernorates("", page, limit, locale);
        setData(result.governorates || []);
        setTotalCount(result.totalCount || 0);
        return;
      }
      if (isPlace) {
        const result = await getPlaces(
          "",
          page,
          limit,
          locale,
          sortBy,
          activeGovernorate,
          selectedCategory.catId || "",
          selectedCategory.subCatId || ""
        );
        setData(result.places || []);
        setTotalCount(result.totalCount || 0);
        return;
      }
      if (isNight) {
        const result = await getNights(
          "",
          page,
          limit,
          locale,
          sortBy,
          activeGovernorate,
          selectedCategory.catId || "",
          selectedCategory.subCatId || ""
        );
        setData(result.nights || []);
        setTotalCount(result.totalCount || 0);
        return;
      }
      if (isEvent) {
        const result = await getEvents(
          "",
          page,
          limit,
          locale,
          sortBy,
          activeGovernorate,
        );
        setData(result.events || []);
        setTotalCount(result.totalCount || 0);
        return;
      }
      if (!isProduct) {
        setData([]);
        setTotalCount(0);
        return;
      }
      const params = {
        page,
        limit,
        lang: locale,
        sort: sortBy,
      };
      if (priceRange[0] !== 0) params.minPrice = priceRange[0];
      if (priceRange[1] !== 10000) params.maxPrice = priceRange[1];
      if (availability === "inStock") params.stock = "in";
      if (availability === "outOfStock") params.stock = "out";
      if (selectedCategory.catId) params.category = selectedCategory.catId;
      if (selectedCategory.subCatId) params.subCategory = selectedCategory.subCatId;

      const result = await getProducts(params);
      setData((result.products || []).map(normalizeProduct));
      setTotalCount(result.totalCount || 0);
    } catch (err) {
      console.error("Failed to fetch data:", err);
      setData([]);
      setTotalCount(0);
    } finally {
      setLoading(false);
    }
  }, [page, limit, sortBy, availability, priceRange, selectedCategory, locale, isProduct, isGov, isPlace, isNight, isEvent, activeGovernorate]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    setPage(1);
  }, [availability, priceRange, selectedCategory, sortBy, limit]);

  const handleRemoveFilter = (filter) => {
    if (filter === "availability") setAvailability(null);
    if (filter === "price") setPriceRange([0, 10000]);
    if (filter === "cat")
      setSelectedCategory({ catId: null, subCatId: null, catLabel: null, subCatLabel: null });
    if (filter === "subCat")
      setSelectedCategory((prev) => ({ ...prev, subCatId: null, subCatLabel: null }));
  };

  const handleResetAllFilters = () => {
    setAvailability(null);
    setPriceRange([0, 10000]);
    setSelectedCategory({ catId: null, subCatId: null, catLabel: null, subCatLabel: null });
  };

  const hasActiveFilters =
    availability ||
    priceRange[0] !== 0 ||
    priceRange[1] !== 10000 ||
    selectedCategory.catId ||
    selectedCategory.subCatId;

  const handlePageChange = ({ selected }) => {
    setPage(selected + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const selectedSort = getSortOptions(locale, type).find((o) => o.id === sortBy) || null;
  const selectedLimit = getLimitOptions().find((o) => o.id === limit) || null;

  return (
    <div className="fluid-container big-holder">
      {type !== "gov" && (
        <Filters
          availability={availability}
          priceRange={priceRange}
          selectedCategory={selectedCategory}
          setAvailability={setAvailability}
          setPriceRange={setPriceRange}
          setSelectedCategory={setSelectedCategory}
          showAvailability={isProduct}
          catsType={type}
          screenSize={screenSize}
          active={openFilters}
          setActive={setOpenFilters}
          hasActive={Boolean(hasActiveFilters)}
          onReset={handleResetAllFilters}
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
                  title="Grid View"
                >
                  <IoGrid />
                </button>
                <button
                  className={`view-btn ${viewMode === "list" ? "active" : ""}`}
                  onClick={() => setViewMode("list")}
                  title="List View"
                >
                  <FaList />
                </button>
              </div>
            </div>
            {!compactToolbar && (
            <div className="sort-bar-right">
              <SelectOptions
                className="marketplace-sort-select marketplace-limit-select"
                options={getLimitOptions()}
                value={selectedLimit}
                onChange={(opt) => setLimit(opt.id)}
                placeholder="count per page"
                valuePrefix="Limit: "
              />

              <SelectOptions
                className="marketplace-sort-select"
                options={getSortOptions(locale, type)}
                value={selectedSort}
                onChange={(opt) => setSortBy(opt.id)}
                placeholder="Sort by"
                valuePrefix="Sort by: "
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

            {availability && (
              <p onClick={() => handleRemoveFilter("availability")}>
                {t.marketplace.availability}: {t.cart[availability]}
                <IoIosClose className="remove" />
              </p>
            )}

            {(priceRange[0] !== 0 || priceRange[1] !== 10000) && (
              <p onClick={() => handleRemoveFilter("price")}>
                {t.dashboard.forms.price}: {priceRange[0]} - {priceRange[1]}
                <IoIosClose className="remove" />
              </p>
            )}

            {selectedCategory.catLabel && (
              <p onClick={() => handleRemoveFilter("cat")}>
                {t.dashboard.forms.category}: {selectedCategory.catLabel}
                <IoIosClose className="remove" />
              </p>
            )}

            {selectedCategory.subCatLabel && (
              <p onClick={() => handleRemoveFilter("subCat")}>
                {t.dashboard.forms.subCategory}: {selectedCategory.subCatLabel}
                <IoIosClose className="remove" />
              </p>
            )}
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
        ) : data.length === 0 ? (
          <NoResultsFoundCard
            locale={locale}
            type={type}
            activeFilters={[
              availability && {
                key: "availability",
                label: `${t.marketplace.availability}: ${t.cart[availability]}`,
                onRemove: () => handleRemoveFilter("availability"),
              },
              (priceRange[0] !== 0 || priceRange[1] !== 10000) && {
                key: "price",
                label: `${t.dashboard.forms.price}: ${priceRange[0]} - ${priceRange[1]}`,
                onRemove: () => handleRemoveFilter("price"),
              },
              selectedCategory.catLabel && {
                key: "cat",
                label: `${t.dashboard.forms.category}: ${selectedCategory.catLabel}`,
                onRemove: () => handleRemoveFilter("cat"),
              },
              selectedCategory.subCatLabel && {
                key: "subCat",
                label: `${t.dashboard.forms.subCategory}: ${selectedCategory.subCatLabel}`,
                onRemove: () => handleRemoveFilter("subCat"),
              },
            ].filter(Boolean)}
            onResetFilters={handleResetAllFilters}
          />
        ) : viewMode === "list" && (isProduct || isPlace || isNight || isEvent) ? (
          <div className="list-holder">
            {data.map((item) => (
              <ListItem key={item.id} item={item} type={type} />
            ))}
          </div>
        ) : (
          <div className="grid-holder">
            {data.map((item) => (
              <CardItem key={item.id} item={item} type={type} />
            ))}
          </div>
        )}

        {(isProduct || isGov || isPlace || isNight || isEvent) && totalCount > limit && (
          <Pagination
            pageCount={Math.ceil(totalCount / limit)}
            screenSize={screenSize}
            onPageChange={handlePageChange}
            forcePage={page - 1}
          />
        )}
      </div>
    </div>
  );
}
