"use client";

import React, { useContext, useEffect, useRef, useState } from "react";
import { FaSearch } from "react-icons/fa";
import { IoIosArrowDown, IoIosClose } from "react-icons/io";
import { IoMdClose } from "react-icons/io";
import { dashboard } from "@/Contexts/dashboard";
import { mainContext } from "@/Contexts/mainContext";
import { getBreadcrumbItems } from "@/utlies/getBreadcrumbItems";
import useTranslate from "@/Contexts/useTranslation";
import { getSupportCategories } from "@/services/support/support.service";

function FilterMenu({
  label,
  triggerLabel,
  active,
  value,
  search,
  setSearch,
  onOpen,
  onClose,
  disabled = false,
  children,
}) {
  return (
    <div className="toolbar-filter-menu">
      <button
        type="button"
        className={`toolbar-filter-trigger ${disabled ? "disabled" : ""}`}
        onClick={() => {
          if (disabled) return;
          if (active) {
            onClose();
          } else {
            onOpen();
          }
        }}
      >
        <div className="toolbar-filter-copy">
          <strong className="ellipsis">{value?.name || value || triggerLabel || label}</strong>
        </div>
        {active ? <IoMdClose className="main-ico" /> : <IoIosArrowDown className="main-ico" />}
      </button>

      <div className={`toolbar-filter-dropdown backdrop-blur ${active ? "active" : ""}`}>
        <div className="toolbar-filter-search">
          <FaSearch />
          <input
            autoFocus={active}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={label}
            className="search-input"
          />
        </div>
        <div className="toolbar-filter-options">{children}</div>
      </div>
    </div>
  );
}

const ORDER_STATUS_OPTIONS = [
  { key: "all", labelEn: "All Orders", labelAr: "كل الطلبات" },
  { key: "pending", labelEn: "Pending", labelAr: "قيد الانتظار" },
  { key: "confirmed", labelEn: "Confirmed", labelAr: "مؤكد" },
  { key: "processing", labelEn: "Processing", labelAr: "قيد المعالجة" },
  { key: "shipped", labelEn: "Shipped", labelAr: "تم الشحن" },
  { key: "delivered", labelEn: "Delivered", labelAr: "تم التوصيل" },
  { key: "cancelled", labelEn: "Cancelled", labelAr: "ملغي" },
  { key: "returned", labelEn: "Returned", labelAr: "مرتجع" },
];

const SUPPORT_STATUS_OPTIONS = [
  { key: "all", labelEn: "All Statuses", labelAr: "كل الحالات" },
  { key: "open", labelEn: "Open", labelAr: "مفتوحة" },
  { key: "in_progress", labelEn: "In Progress", labelAr: "قيد المتابعة" },
  { key: "on_hold", labelEn: "On Hold", labelAr: "معلقة" },
  { key: "closed", labelEn: "Closed", labelAr: "مغلقة" },
];

const SUPPORT_METHOD_OPTIONS = [
  { key: "all", labelEn: "All Methods", labelAr: "جميع الطرق" },
  { key: "whatsapp", labelEn: "WhatsApp", labelAr: "واتساب" },
  { key: "email", labelEn: "Email", labelAr: "بريد إلكتروني" },
  { key: "phone", labelEn: "Phone Call", labelAr: "مكالمة هاتفية" },
];

function DashboardToolbar() {
  const {
    pathname,
    searchParams,
    searchText,
    setSearchText,
    selectedCats,
    filtersState,
    updateFilter,
  } = useContext(dashboard);
  const {
    locale,
    governorates,
    placeCategories,
    nightCategories,
    productCategories,
  } = useContext(mainContext);
  const t = useTranslate();
  const localeKey = String(locale || "EN").toUpperCase();
  const getLocaleName = (item) => item?.translations?.[localeKey]?.name || item?.name || "";
  const inputRef = useRef(null);
  const [activeMenu, setActiveMenu] = useState(null);
  const [catsSearch, setCatsSearch] = useState("");

  const navigationitems = getBreadcrumbItems(pathname, searchParams);
  const pageKey = navigationitems[0]?.name?.toLowerCase().replace(/\s+/g, "_");

  const citys = ["places_list", "events_list", "nights_list"].includes(pageKey)
    ? governorates
    : undefined;

  const cats =
    pageKey === "places_list"
      ? placeCategories
      : pageKey === "nights_list"
        ? nightCategories
        : undefined;

  const prodCats = pageKey === "products_list" ? productCategories : undefined;

  const subCats =
    pageKey === "places_list" || pageKey === "nights_list"
      ? selectedCats.cat?.subCategories
      : pageKey === "products_list"
        ? selectedCats.category?.subCategories
      : undefined;

  const filteredGovs = citys?.filter((x) =>
    getLocaleName(x).toLowerCase().includes(catsSearch.toLowerCase()),
  );

  const filteredCats = cats?.filter((x) =>
    getLocaleName(x).toLowerCase().includes(catsSearch.toLowerCase()),
  );

  const filteredSubCats = subCats?.filter((x) =>
    getLocaleName(x).toLowerCase().includes(catsSearch.toLowerCase()),
  );

  const filteredProdCats = prodCats?.filter((x) =>
    getLocaleName(x).toLowerCase().includes(catsSearch.toLowerCase()),
  );

  const isGovernoratesPage = pageKey === "governorates_list";
  const isCategoriesPage = pageKey === "categories_list";
  const isPlacesPage = pageKey === "places_list";
  const isEventsPage = pageKey === "events_list";
  const isOrdersPage = pageKey === "orders_list";
  const isSupportPage = pageKey === "support_list";
  const [supportCategories, setSupportCategories] = useState([]);

  useEffect(() => {
    if (isSupportPage) {
      getSupportCategories(locale)
        .then((res) => {
          setSupportCategories(Array.isArray(res) ? res : []);
        })
        .catch(() => setSupportCategories([]));
    }
  }, [isSupportPage, locale]);

  const filteredSupportCats = supportCategories?.filter((x) =>
    getLocaleName(x).toLowerCase().includes(catsSearch.toLowerCase()),
  );
  const shouldShowSubCatFilter =
    pageKey === "places_list" || pageKey === "nights_list" || pageKey === "products_list";
  const selectedParentCategory =
    pageKey === "products_list" ? selectedCats.category : selectedCats.cat;
  const subCatTriggerLabel = !selectedParentCategory
    ? t.head.filterSubCat
    : (subCats?.length ?? 0) > 0
      ? t.head.filterSubCat
      : locale === "AR"
        ? "لا توجد أقسام فرعية بعد"
        : "No sub categories yet";

  const openMenu = (menu) => {
    setActiveMenu(menu);
    setCatsSearch("");
  };

  // the credits page has its own search, next to its list of customers
  const hasOwnTools = ["/form", "/review", "/credits"].some((part) => pathname.includes(part));
  if (hasOwnTools || !navigationitems[0]) {
    return null;
  }

  return (
    <div className="dashboard-toolbar-shell">
      <div
        className={`dashboard-toolbar-row ${isGovernoratesPage || isCategoriesPage ? "governorates-toolbar-row" : ""} ${isEventsPage ? "events-toolbar-row" : ""} ${pageKey === "products_list" ? "products-toolbar-row" : ""} ${isOrdersPage ? "orders-toolbar-row" : ""} ${isSupportPage ? "support-toolbar-row" : ""}`}
      >
        {!isCategoriesPage ? (
          <div className="dashboard-toolbar-search compact">
            <div
              className={`dashboard-toolbar-search-input ${searchText ? "has-value" : ""}`}
            >
              <input
                ref={inputRef}
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder={`${t.head.searchIn} ${navigationitems[0]?.name}`}
              />
              {searchText ? (
                <IoIosClose
                  className="main-ico"
                  onClick={() => setSearchText("")}
                  style={{ padding: "0px" }}
                />
              ) : (
                <FaSearch className="main-ico" onClick={() => inputRef.current?.focus()} />
              )}
            </div>
          </div>
        ) : null}

        {citys?.length > 0 && (
          <FilterMenu
            label={t.head.filterGov}
            active={activeMenu === "gov"}
            value={selectedCats.gov ? { ...selectedCats.gov, name: getLocaleName(selectedCats.gov) } : null}
            search={catsSearch}
            setSearch={setCatsSearch}
            onOpen={() => openMenu("gov")}
            onClose={() => setActiveMenu(null)}
          >
            {filteredGovs?.length ? (
              filteredGovs.map((x) => {
                const isActive =
                  selectedCats.gov?._id === x._id ||
                  selectedCats.gov?.id === x._id ||
                  selectedCats.gov === x._id;
                return (
                  <button
                    key={x._id}
                    className={isActive ? "active" : ""}
                    onClick={() => {
                      updateFilter("gov", isActive ? null : x, "categories");
                      setActiveMenu(null);
                    }}
                  >
                    {getLocaleName(x)}
                  </button>
                );
              })
            ) : (
              <div className="no-results">{t.head.noResults}</div>
            )}
          </FilterMenu>
        )}

        {isEventsPage && (
          <FilterMenu
            label={t.dashboard?.tables?.status || "Status"}
            active={activeMenu === "status"}
            value={filtersState.status || null}
            search={catsSearch}
            setSearch={setCatsSearch}
            onOpen={() => openMenu("status")}
            onClose={() => setActiveMenu(null)}
          >
            {[
              { key: "ongoing", label: locale === "AR" ? "جاري" : "Ongoing" },
              { key: "ended", label: locale === "AR" ? "منتهي" : "Ended" },
              { key: "upcoming", label: locale === "AR" ? "قادم" : "Upcoming" },
            ].map((s) => {
              const isActive = filtersState.status === s.key;
              return (
                <button
                  key={s.key}
                  className={isActive ? "active" : ""}
                  onClick={() => {
                    updateFilter("status", isActive ? "" : s.key, "filters");
                    setActiveMenu(null);
                  }}
                >
                  {s.label}
                </button>
              );
            })}
          </FilterMenu>
        )}

        {cats?.length > 0 && (
          <FilterMenu
            label={t.head.filterCat}
            active={activeMenu === "cat"}
            value={selectedCats.cat ? { ...selectedCats.cat, name: getLocaleName(selectedCats.cat) } : null}
            search={catsSearch}
            setSearch={setCatsSearch}
            onOpen={() => openMenu("cat")}
            onClose={() => setActiveMenu(null)}
          >
            {filteredCats?.length ? (
              filteredCats.map((x) => {
                const isActive =
                  (selectedCats.cat?._id || selectedCats.cat?.id) ===
                  (x._id || x.id);
                return (
                  <button
                    key={x._id || x.id}
                    className={isActive ? "active" : ""}
                    onClick={() => {
                      updateFilter("cat", isActive ? null : x, "categories");
                      updateFilter("subCat", null, "categories");
                      setActiveMenu(null);
                    }}
                  >
                    {x.icon ? <span>{x.icon} </span> : null}
                    {getLocaleName(x)}
                  </button>
                );
              })
            ) : (
              <div className="no-results">{t.head.noResults}</div>
            )}
          </FilterMenu>
        )}

        {prodCats?.length > 0 && (
          <FilterMenu
            label={t.head.filterCat}
            active={activeMenu === "prodCat"}
            value={selectedCats.category ? { ...selectedCats.category, name: getLocaleName(selectedCats.category) } : null}
            search={catsSearch}
            setSearch={setCatsSearch}
            onOpen={() => openMenu("prodCat")}
            onClose={() => setActiveMenu(null)}
          >
            {filteredProdCats?.length ? (
              filteredProdCats.map((x) => (
                <button
                  key={x._id}
                  className={selectedCats.category?._id == x._id ? "active" : ""}
                  onClick={() => {
                    updateFilter(
                      "category",
                      selectedCats.category?._id == x._id ? null : x,
                      "categories",
                    );
                    updateFilter("subCat", null, "categories");
                    setActiveMenu(null);
                  }}
                >
                  {x.icon ? <span>{x.icon} </span> : null}
                  {getLocaleName(x)}
                </button>
              ))
            ) : (
              <div className="no-results">{t.head.noResults}</div>
            )}
          </FilterMenu>
        )}

        {shouldShowSubCatFilter && (
          <FilterMenu
            label={t.head.filterSubCat}
            triggerLabel={subCatTriggerLabel}
            active={activeMenu === "subCat"}
            value={selectedCats.subCat ? { ...selectedCats.subCat, name: getLocaleName(selectedCats.subCat) } : null}
            search={catsSearch}
            setSearch={setCatsSearch}
            disabled={!selectedParentCategory || (subCats?.length ?? 0) === 0}
            onOpen={() => openMenu("subCat")}
            onClose={() => setActiveMenu(null)}
          >
            {filteredSubCats?.length ? (
              filteredSubCats.map((x) => {
                const isActive =
                  (selectedCats.subCat?._id || selectedCats.subCat?.id) ===
                  (x._id || x.id);
                return (
                  <button
                    key={x._id || x.id}
                    className={isActive ? "active" : ""}
                    onClick={() => {
                      updateFilter("subCat", isActive ? null : x, "categories");
                      setActiveMenu(null);
                    }}
                  >
                    {x.icon ? <span>{x.icon} </span> : null}
                    {getLocaleName(x)}
                  </button>
                );
              })
            ) : (
              <div className="no-results">{t.head.noResults}</div>
            )}
          </FilterMenu>
        )}

        {isOrdersPage && (
          <FilterMenu
            label={locale === "AR" ? "تصفية حسب الحالة" : "Filter Status"}
            triggerLabel={
              ORDER_STATUS_OPTIONS.find(
                (s) => s.key === (filtersState.status || "all")
              )?.[locale === "AR" ? "labelAr" : "labelEn"] ||
              (locale === "AR" ? "كل الطلبات" : "All Orders")
            }
            active={activeMenu === "orderStatus"}
            value={
              filtersState.status && filtersState.status !== "all"
                ? {
                    name: ORDER_STATUS_OPTIONS.find(
                      (s) => s.key === filtersState.status
                    )?.[locale === "AR" ? "labelAr" : "labelEn"],
                  }
                : null
            }
            search={catsSearch}
            setSearch={setCatsSearch}
            onOpen={() => openMenu("orderStatus")}
            onClose={() => setActiveMenu(null)}
          >
            {ORDER_STATUS_OPTIONS.filter((opt) =>
              (locale === "AR" ? opt.labelAr : opt.labelEn)
                .toLowerCase()
                .includes(catsSearch.toLowerCase())
            ).map((opt) => {
              const currentVal = filtersState.status || "all";
              const isActive = currentVal === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  className={isActive ? "active" : ""}
                  onClick={() => {
                    updateFilter("status", opt.key === "all" ? "" : opt.key, "filters");
                    setActiveMenu(null);
                  }}
                >
                  {locale === "AR" ? opt.labelAr : opt.labelEn}
                </button>
              );
            })}
          </FilterMenu>
        )}

        {isSupportPage && (
          <FilterMenu
            label={locale === "AR" ? "تصفية حسب الحالة" : "Filter Status"}
            triggerLabel={
              SUPPORT_STATUS_OPTIONS.find(
                (s) => s.key === (filtersState.status || "all")
              )?.[locale === "AR" ? "labelAr" : "labelEn"] ||
              (locale === "AR" ? "كل الحالات" : "All Statuses")
            }
            active={activeMenu === "supportStatus"}
            value={
              filtersState.status && filtersState.status !== "all"
                ? {
                    name: SUPPORT_STATUS_OPTIONS.find(
                      (s) => s.key === filtersState.status
                    )?.[locale === "AR" ? "labelAr" : "labelEn"],
                  }
                : null
            }
            search={catsSearch}
            setSearch={setCatsSearch}
            onOpen={() => openMenu("supportStatus")}
            onClose={() => setActiveMenu(null)}
          >
            {SUPPORT_STATUS_OPTIONS.filter((opt) =>
              (locale === "AR" ? opt.labelAr : opt.labelEn)
                .toLowerCase()
                .includes(catsSearch.toLowerCase())
            ).map((opt) => {
              const currentVal = filtersState.status || "all";
              const isActive = currentVal === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  className={isActive ? "active" : ""}
                  onClick={() => {
                    updateFilter("status", opt.key === "all" ? "" : opt.key, "filters");
                    setActiveMenu(null);
                  }}
                >
                  {locale === "AR" ? opt.labelAr : opt.labelEn}
                </button>
              );
            })}
          </FilterMenu>
        )}

        {isSupportPage && (
          <FilterMenu
            label={locale === "AR" ? "طريقة التواصل" : "Contact Method"}
            triggerLabel={
              SUPPORT_METHOD_OPTIONS.find(
                (m) => m.key === (filtersState.method || "all")
              )?.[locale === "AR" ? "labelAr" : "labelEn"] ||
              (locale === "AR" ? "جميع الطرق" : "All Methods")
            }
            active={activeMenu === "supportMethod"}
            value={
              filtersState.method && filtersState.method !== "all"
                ? {
                    name: SUPPORT_METHOD_OPTIONS.find(
                      (m) => m.key === filtersState.method
                    )?.[locale === "AR" ? "labelAr" : "labelEn"],
                  }
                : null
            }
            search={catsSearch}
            setSearch={setCatsSearch}
            onOpen={() => openMenu("supportMethod")}
            onClose={() => setActiveMenu(null)}
          >
            {SUPPORT_METHOD_OPTIONS.filter((opt) =>
              (locale === "AR" ? opt.labelAr : opt.labelEn)
                .toLowerCase()
                .includes(catsSearch.toLowerCase())
            ).map((opt) => {
              const currentVal = filtersState.method || "all";
              const isActive = currentVal === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  className={isActive ? "active" : ""}
                  onClick={() => {
                    updateFilter("method", opt.key === "all" ? "" : opt.key, "filters");
                    setActiveMenu(null);
                  }}
                >
                  {locale === "AR" ? opt.labelAr : opt.labelEn}
                </button>
              );
            })}
          </FilterMenu>
        )}

        {isSupportPage && supportCategories?.length > 0 && (
          <FilterMenu
            label={t.head?.filterCat || (locale === "AR" ? "فئة المشكلة" : "Category")}
            triggerLabel={
              selectedCats.cat
                ? getLocaleName(selectedCats.cat) || selectedCats.cat.name || (locale === "AR" ? "الفئة المختارة" : "Selected Category")
                : (locale === "AR" ? "جميع الفئات" : "All Categories")
            }
            active={activeMenu === "supportCat"}
            value={
              selectedCats.cat
                ? { name: getLocaleName(selectedCats.cat) || selectedCats.cat.name }
                : null
            }
            search={catsSearch}
            setSearch={setCatsSearch}
            onOpen={() => openMenu("supportCat")}
            onClose={() => setActiveMenu(null)}
          >
            <button
              type="button"
              className={!selectedCats.cat ? "active" : ""}
              onClick={() => {
                updateFilter("cat", null, "categories");
                setActiveMenu(null);
              }}
            >
              {locale === "AR" ? "جميع الفئات" : "All Categories"}
            </button>
            {filteredSupportCats?.map((c) => {
              const cId = c._id || c.id;
              const isActive =
                (selectedCats.cat?._id || selectedCats.cat?.id || selectedCats.cat) === cId;
              return (
                <button
                  key={cId}
                  type="button"
                  className={isActive ? "active" : ""}
                  onClick={() => {
                    updateFilter("cat", isActive ? null : c, "categories");
                    setActiveMenu(null);
                  }}
                >
                  {getLocaleName(c)}
                </button>
              );
            })}
          </FilterMenu>
        )}

        {!citys?.length && !cats?.length && !subCats?.length && !prodCats?.length && !isOrdersPage && !isSupportPage ? null : null}
      </div>
    </div>
  );
}

export default DashboardToolbar;
