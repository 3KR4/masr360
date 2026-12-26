"use client";

import React, { useCallback, useContext, useEffect, useState } from "react";
import Image from "@/components/ui/AppImage";
import Link from "next/link";
import { FaEye, FaTrashAlt } from "react-icons/fa";
import { FaLocationDot, FaListCheck } from "react-icons/fa6";
import CoinIcon from "@/components/credits/CoinIcon";
import { MdEdit } from "react-icons/md";
import Pagination from "@/components/settings/Pagination";
import DisplayPrice from "@/components/DisplayPrice";
import { mainContext } from "@/Contexts/mainContext";
import { dashboard } from "@/Contexts/dashboard";
import useTranslate from "@/Contexts/useTranslation";
import { useNotification } from "@/Contexts/NotificationContext";
import { getAll, remove } from "@/services/games/games.service";
import DeleteConfirmModal from "@/components/dashboard/DeleteConfirmModal";
import "@/styles/pages/cart.css";
import "@/styles/pages/tables.css";
import { formatCredits } from "@/utils/credits";

const DASHBOARD_LIST_IMAGE_PLACEHOLDER = "/images/dashboard-product-placeholder.svg";

export default function DashboardGames() {
  const { screenSize, locale } = useContext(mainContext);
  const { searchText } = useContext(dashboard);
  const t = useTranslate();
  const { addNotification } = useNotification();

  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageCount, setPageCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const limit = 4;

  const fetchGames = useCallback(async () => {
    try {
      setLoading(true);
      const { games: gamesData, totalCount } = await getAll(searchText, page, limit, locale);
      setGames(gamesData || []);
      setTotalCount(totalCount || 0);
      setPageCount(Math.max(1, Math.ceil((totalCount || 0) / limit)));
    } catch (error) {
      console.error("Error fetching games:", error);
      setGames([]);
      setPageCount(1);
    } finally {
      setLoading(false);
    }
  }, [limit, page, searchText, locale]);

  useEffect(() => {
    setPage(1);
  }, [locale, searchText]);

  useEffect(() => {
    fetchGames();
  }, [fetchGames]);

  const confirmDelete = async () => {
    if (!itemToDelete) return;
    try {
      setIsDeleting(true);
      await remove(itemToDelete._id || itemToDelete.id);
      await fetchGames();
      addNotification({
        type: "success",
        message: t.dashboard.tables.gameDeleted || "Game has been deleted successfully",
      });
      setItemToDelete(null);
    } catch (error) {
      console.error(error);
      addNotification({
        type: "warning",
        message: error.response?.data?.message || "Something went wrong",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="dash-holder">
      <div className="body">
        <div className="table-container games">
          <div className="table-header">
            {screenSize !== "small" ? (
              <>
                <div className="header-item details">
                  {t.dashboard.tables.gameDetails}
                </div>
                <div className="header-item">{t.dashboard.tables.stages}</div>
                <div className="header-item">{t.dashboard.tables.credits}</div>
                <div className="header-item">{t.dashboard.tables.price}</div>
                <div className="header-item">{t.dashboard.tables.actions}</div>
              </>
            ) : (
              <div className="header-item" style={{ fontSize: "17px" }}>
                {t.dashboard.tables.games}
              </div>
            )}
          </div>

          <div className="table-items">
            {games.map((item) => {
              const itemId = item?._id || item?.id;
              const itemName = item?.title || item?.name || "";
              const itemDescription = item?.desc || item?.description || "";
              const placeId =
                item?.placeId ||
                (typeof item?.place === "object" ? item?.place?._id : item?.place) ||
                "";
              const placeName =
                item?.placeName ||
                (typeof item?.place === "object" ? item?.place?.name : "") ||
                "—";
              const imageUrl =
                item?.image ||
                item?.placeImgs?.[0] ||
                (typeof item?.place === "object" ? item?.place?.imgs?.[0]?.url : "") ||
                "";
              const stagesCount = Array.isArray(item?.stages)
                ? item.stages.length
                : item?.totalSteps || 0;
              const price = Number(item?.price || 0);

              return (
                <div key={itemId} className="table-item">
                  <div className="holder">
                    <Link href={`/games/preview/${itemId}`} className="item-image">
                      <Image
                        src={imageUrl || DASHBOARD_LIST_IMAGE_PLACEHOLDER}
                        alt={itemName || "Game image"}
                        fill sizes="120px"
                        className="product-image"
                      />
                    </Link>

                    <div className="item-details">
                      <Link href={`/games/preview/${itemId}`} className="item-name">
                        {itemName}
                      </Link>
                      <p className="description">{itemDescription}</p>
                      {placeId ? (
                        <Link href={`/places/${placeId}`} className="link game-place">
                          <FaLocationDot /> {placeName}
                        </Link>
                      ) : (
                        <span className="link game-place">
                          <FaLocationDot /> {placeName}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="item-overview">
                    <h4>
                      {stagesCount} <FaListCheck />
                    </h4>
                  </div>

                  <div className="item-overview">
                    <h4 className="">
                      {formatCredits(item?.totalCredits)} <CoinIcon />
                    </h4>
                  </div>

                  <div className="item-price">
                    {price > 0 ? (
                      <DisplayPrice
                        price={price}
                        sale={item?.discount}
                        stock={1}
                        qty={1}
                        dashboard={true}
                      />
                    ) : (
                      <h4 className="">{t.dashboard.tables.free}</h4>
                    )}
                  </div>

                  <div className="actions">
                    <Link href={`/games/preview/${itemId}`}>
                      <FaEye className="view" title={t.dashboard.tables.view} />
                    </Link>
                    <hr />
                    <Link href={`/dashboard/games/form?edit=${itemId}`}>
                      <MdEdit className="edit" title={t.dashboard.tables.edit} />
                    </Link>
                    <hr />
                    <FaTrashAlt
                      className="delete"
                      title={t.dashboard.tables.delete}
                      onClick={() => setItemToDelete(item)}
                    />
                  </div>
                </div>
              );
            })}

            {!loading && games.length === 0 ? (
              <div className="table-item">
                <div className="holder">
                  <div className="item-details">
                    <p className="description">
                      {t.dashboard?.forms?.noResults || "No games found"}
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
        itemName={itemToDelete?.title || itemToDelete?.name || ""}
      />
    </div>
  );
}
