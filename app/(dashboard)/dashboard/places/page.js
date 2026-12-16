"use client";

import React, { useCallback, useContext, useEffect, useMemo, useState } from "react";
import Image from "@/components/ui/AppImage";
import Link from "next/link";
import { FaEye, FaTrashAlt } from "react-icons/fa";
import { FaLocationDot } from "react-icons/fa6";
import { MdEdit } from "react-icons/md";
import Pagination from "@/components/settings/Pagination";
import { mainContext } from "@/Contexts/mainContext";
import { dashboard } from "@/Contexts/dashboard";
import { placesAr, placesEn } from "@/data";
import useTranslate from "@/Contexts/useTranslation";
import { getAll, remove } from "@/services/places/places.service";
import { useNotification } from "@/Contexts/NotificationContext";
import { getAll as getCategories } from "@/services/categories/categories.service";
import { getAll as getGovernorates } from "@/services/govenorates/govenorates.service";
import DeleteConfirmModal from "@/components/dashboard/DeleteConfirmModal";
import "@/styles/pages/cart.css";
import "@/styles/pages/tables.css";

const DASHBOARD_LIST_IMAGE_PLACEHOLDER = "/images/dashboard-product-placeholder.svg";

export default function Places() {
  const { screenSize, locale } = useContext(mainContext);
  const { searchText, selectedCats } = useContext(dashboard);
  const t = useTranslate();
  const localPlaces = locale === "EN" ? placesEn : placesAr;
  const { addNotification } = useNotification();

  const [places, setPlaces] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageCount, setPageCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [governorates, setGovernorates] = useState([]);
  const [governoratesLoading, setGovernoratesLoading] = useState(true);

  // Delete modal state
  const [placeToDelete, setPlaceToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const limit = 6;

  const fetchPlaces = useCallback(async () => {
    try {
      setLoading(true);

      const governorateId =
        selectedCats.gov?._id || selectedCats.gov?.id || selectedCats.gov || "";
      const categoryId = selectedCats.cat?._id || selectedCats.cat?.id || "";
      const subCategoryId = selectedCats.subCat?._id || selectedCats.subCat?.id || "";

      const res = await getAll(
        searchText,
        page,
        limit,
        locale,
        undefined,
        governorateId,
        categoryId,
        subCategoryId,
      );

      const placesData = res.places || [];
      const totalCount = res.totalCount || 0;

      setPlaces(placesData);
      setTotalCount(totalCount);
      setPageCount(Math.max(1, Math.ceil(totalCount / limit)));
    } catch (error) {
      console.error("Error fetching places:", error);
      setPageCount(1);
    } finally {
      setLoading(false);
    }
  }, [limit, locale, page, searchText, selectedCats]);

  const fetchCategories = useCallback(async () => {
    try {
      setCategoriesLoading(true);
      const res = await getCategories({ type: "place", lang: locale });
      const response = res.data.data || res.data;
      setCategories(response || []);
    } catch (error) {
      console.error("Error fetching categories:", error);
      setCategories([]);
    } finally {
      setCategoriesLoading(false);
    }
  }, [locale]);

  const fetchGovernoratesData = useCallback(async () => {
    try {
      setGovernoratesLoading(true);
      const { governorates: govData } = await getGovernorates("", 1, 10000, locale);
      setGovernorates(govData || []);
    } catch (error) {
      console.error("Error fetching governorates:", error);
      setGovernorates([]);
    } finally {
      setGovernoratesLoading(false);
    }
  }, [locale]);

  useEffect(() => {
    setPage(1);
  }, [locale, searchText, selectedCats.cat, selectedCats.gov, selectedCats.subCat]);

  useEffect(() => {
    fetchPlaces();
  }, [fetchPlaces]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
    fetchGovernoratesData();
  }, [fetchGovernoratesData]);

  const categoriesMap = useMemo(() => {
    const map = new Map();
    categories.forEach((category) => {
      map.set(category._id, category);
      if (category.subCategories) {
        category.subCategories.forEach((sub) => {
          map.set(sub._id || sub.id, { ...sub, parentName: category.name });
        });
      }
    });
    return map;
  }, [categories]);

  const getCategoryDisplayNames = useCallback(
    (categoryData, subCategoryData) => {
      if (categoriesLoading) {
        return {
          categoryName: t.dashboard?.tables?.loading || "Loading...",
          subCategoryName: "",
        };
      }

      const categoryId = categoryData?._id || categoryData;
      const subCategoryId = subCategoryData?._id || subCategoryData;
      const categoryFromList = categoriesMap.get(categoryId);
      const subCategoryFromList = categoriesMap.get(subCategoryId);
      const localeKey = String(locale || "EN").toUpperCase();

      const catName =
        categoryData?.translations?.[localeKey]?.name ||
        categoryFromList?.translations?.[localeKey]?.name ||
        categoryData?.name ||
        categoryFromList?.name;
      const subCatName =
        subCategoryData?.translations?.[localeKey]?.name ||
        subCategoryFromList?.translations?.[localeKey]?.name ||
        subCategoryData?.name ||
        subCategoryFromList?.name;

      return {
        categoryName:
          catName || t.dashboard?.tables?.unknownCategory || "Unknown Category",
        subCategoryName: subCatName || "",
      };
    },
    [categoriesLoading, categoriesMap, locale, t],
  );

  const getGovernorateDisplayName = useCallback(
    (governorateData) => {
      if (governoratesLoading) return t.dashboard?.tables?.loading || "Loading...";

      const govId = governorateData?._id || governorateData;
      const govFromList = governorates.find((g) => g._id === govId);
      const localeKey = String(locale || "EN").toUpperCase();

      return (
        governorateData?.translations?.[localeKey]?.name ||
        govFromList?.translations?.[localeKey]?.name ||
        governorateData?.name ||
        govFromList?.name ||
        "Unknown Governorate"
      );
    },
    [governorates, governoratesLoading, locale, t],
  );

  const deletePlaces = async () => {
    if (!placeToDelete) return;
    const id = placeToDelete._id;
    try {
      setIsDeleting(true);
      await remove(id);
      await fetchPlaces();
      addNotification({
        type: "success",
        message: locale === "AR" ? "تم حذف المزار بنجاح" : "Place has been deleted successfully",
      });
      setPlaceToDelete(null);
    } catch (error) {
      console.error(error);
      addNotification({
        type: "warning",
        message: error.response?.data?.message || error.response?.data?.errors?.[0]?.msg || "Something went wrong",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="dash-holder">
      <div className="body">
        <div className="table-container governorates places">
          <div className="table-header">
            {screenSize !== "small" ? (
              <>
                <div className="header-item details">
                  {t.dashboard.tables.placeDetails}
                </div>
                <div className="header-item">
                  {t.dashboard.tables.categoriesAndSubcategories}
                </div>
                <div className="header-item">{t.dashboard.tables.viewsCount}</div>
                <div className="header-item">{t.dashboard.tables.governorate}</div>
                <div className="header-item">{t.dashboard.tables.actions}</div>
              </>
            ) : (
              <div className="header-item" style={{ fontSize: "17px" }}>
                {t.dashboard.tables.cartItems}
              </div>
            )}
          </div>

          <div className="table-items">
            {places.map((item) => {
              const localeKey = String(locale || "EN").toUpperCase();
              const placeEntry = localPlaces.find(
                (x) => String(x.id) === String(item?._id) || x.name === item?.name,
              );
              const govId = item?.governorate?._id || item?.governorate;
              const imageUrl = item?.imgs?.[0]?.url || placeEntry?.images?.[0];
              const placeName =
                item?.translations?.[localeKey]?.name ||
                item?.name ||
                item?.translations?.EN?.name ||
                item?.translations?.AR?.name ||
                placeEntry?.name ||
                "";
              const placeDescription =
                item?.translations?.[localeKey]?.desc ||
                item?.desc ||
                item?.description ||
                item?.translations?.EN?.desc ||
                item?.translations?.AR?.desc ||
                placeEntry?.description ||
                "";

              const { categoryName, subCategoryName } = getCategoryDisplayNames(
                item?.category,
                item?.subCategory,
              );

              return (
                <div key={item?._id} className="table-item">
                  <div className="holder">
                    <Link href="/" className="item-image">
                      <Image
                        src={imageUrl || DASHBOARD_LIST_IMAGE_PLACEHOLDER}
                        alt={placeName || "Place image"}
                        fill sizes="120px"
                        className="product-image"
                      />
                    </Link>

                    <div className="item-details">
                      <Link href="/" className="item-name">
                        {placeName}
                      </Link>
                      <p className="description">{placeDescription}</p>
                    </div>
                  </div>

                  <div className="categories">
                    <h4>{categoryName}</h4>
                    {subCategoryName ? (
                      <>
                        <span>/</span>
                        <h4>{subCategoryName}</h4>
                      </>
                    ) : null}
                  </div>

                  <div className="item-overview">
                    <h4>
                      15000 <FaEye />
                    </h4>
                  </div>

                  <Link href={`/discover/${govId}`} className="link">
                    <FaLocationDot />
                    {getGovernorateDisplayName(item?.governorate)}
                  </Link>

                  <div className="actions">
                    <Link href={`/places/${item?._id}`}>
                      <FaEye className="view" title={t.dashboard.tables.view} />
                    </Link>
                    <hr />
                    <Link href={`/dashboard/places/form?edit=${item?._id}`}>
                      <MdEdit className="edit" title={t.dashboard.tables.edit} />
                    </Link>
                    <hr />
                    <FaTrashAlt
                      className="delete"
                      title={t.dashboard.tables.delete}
                      onClick={() => setPlaceToDelete(item)}
                    />
                  </div>
                </div>
              );
            })}

            {!loading && places.length === 0 ? (
              <div className="table-item">
                <div className="holder">
                  <div className="item-details">
                    <p className="description">
                      {t.dashboard?.forms?.noResults || "No places found"}
                    </p>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {totalCount > limit && (
          <Pagination
            pageCount={pageCount}
            screenSize={screenSize}
            isDashBoard={true}
            onPageChange={(selectedPage) => {
              setPage(selectedPage.selected + 1);
            }}
          />
        )}
      </div>

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={Boolean(placeToDelete)}
        onClose={() => setPlaceToDelete(null)}
        onConfirm={deletePlaces}
        title={locale === "AR" ? "حذف المزار" : "Delete Place"}
        message={
          locale === "AR"
            ? "هل أنت متأكد من حذف هذا المزار السياحي؟ لا يمكن التراجع عن هذا الإجراء."
            : "Are you sure you want to delete this place? This action cannot be undone."
        }
        itemName={
          placeToDelete?.translations?.[locale]?.name ||
          placeToDelete?.name ||
          placeToDelete?.translations?.EN?.name ||
          placeToDelete?.translations?.AR?.name ||
          ""
        }
        loading={isDeleting}
      />
    </div>
  );
}
