"use client";
import React, { useCallback, useContext, useState, useEffect } from "react";
import Rating from "@mui/material/Rating";
import Pagination from "@/components/settings/Pagination";
import Image from "@/components/ui/AppImage";
import "@/styles/pages/cart.css";
import "@/styles/pages/tables.css";
import { FaTrashAlt, FaEye } from "react-icons/fa";
import { mainContext } from "@/Contexts/mainContext";
import { governoratesEn, governoratesAr } from "@/data";
import Link from "next/link";
import { MdEdit } from "react-icons/md";
import { FaPlaceOfWorship } from "react-icons/fa";
import useTranslate from "@/Contexts/useTranslation";
import { getAll, remove } from "@/services/govenorates/govenorates.service";
import { dashboard } from "@/Contexts/dashboard";
import { useNotification } from "@/Contexts/NotificationContext";
import DeleteConfirmModal from "@/components/dashboard/DeleteConfirmModal";

const DASHBOARD_LIST_IMAGE_PLACEHOLDER = "/images/dashboard-product-placeholder.svg";

export default function Governorates() {
  const { locale, screenSize } = useContext(mainContext);
  const { searchText } = useContext(dashboard);
  const t = useTranslate();
  const [governorates, setgovernorates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageCount, setPageCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const limit = 6;
  const { addNotification } = useNotification();

  const fetchGovernorates = useCallback(async () => {
    try {
      setLoading(true);

      const { governorates: govData, totalCount } = await getAll(
        searchText,
        page,
        limit,
        locale,
      );
      setgovernorates(govData || []);
      setTotalCount(totalCount || 0);
      setPageCount(Math.max(1, Math.ceil((totalCount || 0) / limit)));
    } catch (error) {
      console.error("Error fetching governorates:", error);
      setPageCount(1);
    } finally {
      setLoading(false);
    }
  }, [limit, locale, page, searchText]);

  useEffect(() => {
    fetchGovernorates();
  }, [fetchGovernorates]);

  const confirmDelete = async () => {
    if (!itemToDelete) return;
    try {
      setIsDeleting(true);
      const id = itemToDelete._id || itemToDelete.id;
      await remove(id);
      await fetchGovernorates();
      addNotification({
        type: "success",
        message: "Governorate has been deleted successfully",
      });
      setItemToDelete(null);
    } catch (error) {
      console.error(error);
      addNotification({
        type: "warning",
        message: error.response?.data?.message || "Something went wrong ❌",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="dash-holder">
      <div className="body">
        <div className="table-container governorates">
          <div className="table-header">
            {screenSize !== "small" ? (
              <>
                <div className="header-item details">
                  {t.dashboard.tables.governorate_details}
                </div>
                <div className="header-item">
                  {t.dashboard.tables.viewsCount}
                </div>
                <div className="header-item">
                  {t.dashboard.tables.places_count}
                </div>
                <div className="header-item">{t.dashboard.tables.actions}</div>
              </>
            ) : (
              <div className="header-item" style={{ fontSize: "17px" }}>
                cart items
              </div>
            )}
          </div>

          <div className="table-items">
            {governorates?.map((item) => {
              const imageUrl = item?.img?.url || "";
              const govName =
                item?.translations?.[locale]?.name || item?.name || "";

              return (
                <div key={item?._id} className="table-item">
                  <div className="holder">
                    <Link href={`/`} className="item-image">
                      <Image
                        src={imageUrl || DASHBOARD_LIST_IMAGE_PLACEHOLDER}
                        alt={govName || "Governorate image"}
                        fill sizes="120px"
                        className="product-image"
                      />
                    </Link>

                    <div className="item-details">
                      <Link href={`/`} className="item-name">
                        {govName}
                      </Link>
                      <p className="description">
                        {item?.translations?.[locale]?.desc || item?.desc}
                      </p>
                    </div>
                  </div>

                  <div className="item-overview">
                    <h4>
                      15000 <FaEye />
                    </h4>
                  </div>
                  <div className="item-overview">
                    <h4 className="">
                      {item?.placesCount || 0} <FaPlaceOfWorship />
                    </h4>
                  </div>

                  <div className="actions">
                    <Link href={`/discover/${item?._id}`}>
                      <FaEye className="view" />
                    </Link>
                    <hr />
                    <Link
                      href={`/dashboard/governorates/form?edit=${item?._id}`}
                    >
                      <MdEdit className="edit" />
                    </Link>
                    <hr />
                    <FaTrashAlt
                      className="delete"
                      onClick={() => setItemToDelete(item)}
                    />
                  </div>
                </div>
              );
            })}

            {!loading && governorates.length === 0 ? (
              <div className="table-item">
                <div className="holder">
                  <div className="item-details">
                    <p className="description">
                      {t.dashboard?.forms?.noResults || "No governorates found"}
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

      <DeleteConfirmModal
        isOpen={Boolean(itemToDelete)}
        onClose={() => setItemToDelete(null)}
        onConfirm={confirmDelete}
        loading={isDeleting}
        itemName={
          itemToDelete?.translations?.[locale]?.name ||
          itemToDelete?.name ||
          ""
        }
      />
    </div>
  );
}
