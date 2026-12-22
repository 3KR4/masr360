"use client";
import Image from "@/components/ui/AppImage";
import Link from "next/link";
import {
  FaHeart,
  FaCartShopping,
  FaLocationDot,
  FaArrowRight,
  FaArrowLeft,
} from "react-icons/fa6";
import { FaRegHeart } from "react-icons/fa";
import React, { useContext, useEffect, useState } from "react";
import { mainContext } from "@/Contexts/mainContext";
import { PiStepsDuotone } from "react-icons/pi";

import StarRating from "@/components/ui/StarRating";
import DisplayPrice from "@/components/DisplayPrice";
import CountDown from "@/components/CountDown";
import useTranslate from "@/Contexts/useTranslation";
import useCart from "@/hooks/client/useCart";
import useFavoriet from "@/hooks/client/useFavoriet";
import { useRouter } from "next/navigation";
import { governoratesAr, governoratesEn } from "@/data";

export default function CardItem({ item, type, previewGame = false }) {
  const { screenSize, locale } = useContext(mainContext);
  const t = useTranslate();
  const router = useRouter();
  const { addItem, isInCart } = useCart();
  const { toggleItem, isFavorited } = useFavoriet();
  const [addingToCart, setAddingToCart] = useState(false);
  const [togglingFav, setTogglingFav] = useState(false);
  const [itemCartItem, setItemCartItem] = useState(item?.cartItem || null);

  useEffect(() => {
    setItemCartItem(item?.cartItem || null);
  }, [item?.cartItem]);

  const isProduct = type === "product";
  const isPlace = type === "place";
  const isGov = type === "gov";
  const isGame = type === "game";
  const isNight = type === "night";
  const isEvent = type === "event";
  const inCart = isProduct && (!!itemCartItem || isInCart(item?.id));
  const favorited = isProduct
    ? isFavorited("Product", item?.id)
    : isPlace
      ? isFavorited("Place", item?.id)
      : false;
  const isOutOfStock = isProduct && Number(item?.stock || 0) <= 0;

  const handleAddToCart = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isProduct || isOutOfStock || addingToCart) return;
    if (inCart) {
      router.push("/cart");
      return;
    }
    setAddingToCart(true);
    try {
      const added = await addItem(item?.id, 1);
      if (added) setItemCartItem({ cartQuantity: 1 });
    } catch (err) {
      console.error(err);
    } finally {
      setAddingToCart(false);
    }
  };

  const handleToggleFavorite = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    if ((!isProduct && !isPlace) || togglingFav) return;
    const targetType = isProduct ? "Product" : "Place";
    // a filled heart takes the item out again (toggle both ways)
    setTogglingFav(true);
    try {
      await toggleItem(targetType, item?.id);
    } catch (err) {
      console.error(err);
    } finally {
      setTogglingFav(false);
    }
  };

  const getButtonText = () => {
    if (isProduct) return t.mainCard.seeProduct;
    if (isGame) return t.mainCard.startJourney;
    return t.mainCard.seeDetails;
  };

  const activeLocale = String(locale || "EN").toUpperCase();
  const activeLocaleLower = activeLocale.toLowerCase();

  const currentTranslation =
    item?.translations?.[activeLocale] ||
    item?.translations?.[activeLocaleLower] ||
    item?.translations?.[locale];

  const itemName =
    currentTranslation?.name ||
    currentTranslation?.title ||
    item?.name ||
    item?.title ||
    "";

  const itemDesc =
    currentTranslation?.desc ||
    currentTranslation?.description ||
    item?.description ||
    item?.desc ||
    "";

  const currentGovernorate =
    activeLocale === "EN"
      ? governoratesEn?.find(
          (x) =>
            x.id === item?.governorate?.id ||
            x.id === item?.governorate?._id ||
            x.id === item?.governorate,
        )
      : governoratesAr?.find(
          (x) =>
            x.id === item?.governorate?.id ||
            x.id === item?.governorate?._id ||
            x.id === item?.governorate,
        );

  const govTranslations = item?.governorate?.translations;
  const govTrans =
    govTranslations?.[activeLocale] ||
    govTranslations?.[activeLocaleLower] ||
    govTranslations?.[locale];

  const govName =
    govTrans?.name ||
    item?.governorate?.name ||
    item?.governorateName ||
    currentGovernorate?.name ||
    "";

  const govId =
    currentGovernorate?.id ||
    item?.governorate?._id ||
    item?.governorate?.id ||
    (typeof item?.governorate === "string" ? item?.governorate : "");

  const currentGamePlace =
    locale === "EN"
      ? governoratesEn?.find((x) => x.id === item?.place?.id)
      : governoratesAr?.find((x) => x.id === item?.place?.id);

  const getEventDuration = (startDate, endDate) => {
    if (!startDate || !endDate) return "";
    const diff = new Date(endDate).getTime() - new Date(startDate).getTime();
    if (diff <= 0) return "";
    const totalMinutes = Math.floor(diff / (1000 * 60));
    const totalHours = Math.floor(diff / (1000 * 60 * 60));
    const totalDays = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (totalMinutes < 60)
      return `${totalMinutes} ${locale === "AR" ? "دقيقة" : "min"}`;
    if (totalHours < 24)
      return `${totalHours} ${locale === "AR" ? "ساعة" : "hours"}`;
    if (totalDays < 30)
      return `${totalDays} ${locale === "AR" ? "يوم" : "days"}`;
    const months = Math.floor(totalDays / 30);
    return `${months} ${locale === "AR" ? "شهر" : "months"}`;
  };

  // product image badges (top start corner): the sub category (the category
  // when there is none) + a low-stock warning under it
  const pickCatName = (tr, name) =>
    tr?.[activeLocale]?.name || tr?.[activeLocaleLower]?.name || name || "";
  const subCatName = isProduct
    ? pickCatName(item?.subCategoryTranslations, item?.subCategoryName)
    : "";
  const categoryName = isProduct
    ? subCatName || pickCatName(item?.categoryTranslations, item?.categoryName)
    : "";
  const categoryIcon = subCatName ? item?.subCategoryIcon : item?.categoryIcon;
  const stockLeft = Number(item?.stock || 0);
  const lowStock = isProduct && stockLeft > 0 && stockLeft < 5;
  const AR = activeLocale === "AR";

  const eventStartAt = item?.startDate || item?.eventStartAt;
  const eventDuration =
    item?.eventLasts || getEventDuration(item?.startDate, item?.endDate);

  return (
    <div key={item?.id} className={`card ${type}`}>
      {(isProduct || isPlace) && (
        <div className="actions-icon">
          <button
            type="button"
            className={`wish-icon ${favorited ? "active" : ""}${togglingFav ? " is-busy" : ""}`}
            onClick={handleToggleFavorite}
            disabled={togglingFav}
            aria-pressed={favorited}
            aria-label={
              favorited
                ? AR
                  ? "إزالة من المفضلة"
                  : "Remove from favorites"
                : AR
                  ? "أضف للمفضلة"
                  : "Add to favorites"
            }
            title={
              favorited
                ? AR
                  ? "إزالة من المفضلة"
                  : "Remove from favorites"
                : AR
                  ? "أضف للمفضلة"
                  : "Add to favorites"
            }
          >
            {favorited ? <FaHeart /> : <FaRegHeart />}
          </button>
          {isProduct && (
            <button
              type="button"
              className={`cart-icon ${inCart ? "active" : ""}${addingToCart ? " is-busy" : ""}`}
              onClick={handleAddToCart}
              disabled={isOutOfStock || addingToCart}
              aria-label={
                inCart
                  ? AR
                    ? "في السلة، افتح السلة"
                    : "In your cart, open cart"
                  : AR
                    ? "أضف للسلة"
                    : "Add to cart"
              }
              title={
                isOutOfStock
                  ? t.mainCard.outOfStock
                  : inCart
                    ? AR
                      ? "في السلة"
                      : "In your cart"
                    : AR
                      ? "أضف للسلة"
                      : "Add to cart"
              }
            >
              <FaCartShopping />
            </button>
          )}
        </div>
      )}

      <Link
        href={
          isProduct
            ? `/marketplace/${item?.id}`
            : isPlace
              ? `/places/${item?.id}`
              : isGame
                ? `/games/preview/${item?.id}`
                : isNight
                  ? `/nights/${item?.id}`
                  : isEvent
                    ? `/events/${item?.id}`
                    : isGov
                      ? `/discover/${item?.id}`
                      : ""
        }
        className="image-holder"
      >
        <Image
          src={isGov || isGame ? (item?.image || item?.placeImgs?.[0] || "/governorates/cairo.webp") : (item?.images?.[0] || "/governorates/cairo.webp")}
          alt={itemName}
          fill
          sizes="(max-width: 600px) 92vw, (max-width: 1100px) 46vw, 30vw"
        />
        {!isGov && !previewGame && (
          <button className="main-button">{getButtonText()}</button>
        )}
        {isProduct && (categoryName || lowStock) && (
          <span className="card-badges">
            {categoryName && (
              <span className="card-cat">
                {categoryIcon && <span>{categoryIcon}</span>}
                {categoryName}
              </span>
            )}
            {lowStock && (
              <span className="card-low">
                {t.sectionsTitles?.marketplace_showcase?.lowStock
                  ? t.sectionsTitles.marketplace_showcase.lowStock(stockLeft)
                  : AR
                    ? `باقي ${stockLeft} بس`
                    : `Only ${stockLeft} left`}
              </span>
            )}
          </span>
        )}
        {/* Steps count, floating on the image's top start corner */}
        {isGame && Number(item?.totalSteps) > 0 && (
          <span className="card-steps-badge">
            <PiStepsDuotone />
            <strong>{item.totalSteps}</strong>
            <span>{t.games.step}</span>
          </span>
        )}
      </Link>

      {/* TEXT CONTENT */}
      <div className="text-holder">
        <div className="top">
          <Link
            href={
              isProduct
                ? `/marketplace/${item?.id}`
                : isPlace
                  ? `/places/${item?.id}`
                  : isGame
                    ? `/games/preview/${item?.id}`
                    : isNight
                      ? `/nights/${item?.id}`
                      : isEvent
                        ? `/events/${item?.id}`
                        : `/discover/${item?.id}`
            }
            className="name-link ellipsis"
          >
            {itemName}
          </Link>

          {(isPlace || isNight || isEvent) && (
            <Link
              href={`/${isPlace ? "places" : isEvent ? "events" : "nights"}/${govId}`}
              className="location"
            >
              <FaLocationDot />
              {govName}
            </Link>
          )}

          {isGov && item?.count > 0 && (
            <Link className="explore" href={`/discover/${item?.id}`}>
              {screenSize !== "small" ? t.mainCard.explore : ""}{" "}
              {item?.count || 0} {t.mainCard.places}{" "}
              {locale === "EN" ? (
                <FaArrowRight className="arrow" />
              ) : (
                <FaArrowLeft className="arrow" />
              )}
            </Link>
          )}
        </div>

        {/* RATING (game cards don't show reviews) */}
        {/* only when there is something to show: no "no reviews yet" line */}
        {(isProduct || isNight) && !previewGame && item?.rate > 0 && (
          <div className="reviews">
            <StarRating value={item.rate} size={18} />
            <span className="count">
              {item?.reviewsCount || 0} {t.mainCard.reviews}
            </span>
          </div>
        )}
        {isGame && item?.difficulty && t.games[item.difficulty] && (
          <span className="difficulty color">{t.games[item.difficulty]}</span>
        )}
        {/* PRICE */}
        {isProduct && (
          <DisplayPrice
            price={item?.price}
            sale={item?.sale}
            stock={item?.stock}
          />
        )}
        {itemDesc && (
          <p
            className={`ellipsis description ${previewGame ? "no-clamp" : ""}`}
          >
            {itemDesc}
          </p>
        )}
        {/* GAME DETAILS */}
        {isGame && (
          <div className="holder">
            <div className="hold">
              <span className="color">{t.dashboard.forms.price}:</span>
              {Number(item?.price || 0) > 0 ? (
                <DisplayPrice price={item?.price} sale={item?.sale} />
              ) : (
                <span className="estimatedTime color">{t.games.free_to_play}</span>
              )}
            </div>
            <div className="hold">
              <span className="color">{t.games.timeToFinish}:</span>
              <span className="estimatedTime color">{item?.expectedTime || item?.estimatedTime || "30m"}</span>
            </div>
            <div className="hold">
              <span className="color">{t.games.totalCoins}:</span>
              <span className="estimatedTime color">
                {item?.totalCredits ?? item?.totalCoins ?? 0} {t.games.credits}
              </span>
            </div>
          </div>
        )}

        {previewGame && (
          <Link href={`/games/${item?.id}`} className={`main-button`}>
            {t.games.purchase_and_play_now}
          </Link>
        )}

        {/* EVENT */}
        {isEvent && (
          <div className="time-holder">
            <CountDown
              eventStartAt={eventStartAt}
              startLabel={t.mainCard.startAt}
              lastsLabel={t.mainCard.lasts}
            />
            <hr />
            <div>
              <span>{t.mainCard.eventTime}:</span> <span>{eventDuration}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
