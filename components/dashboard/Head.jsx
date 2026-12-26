"use client";
import React, { useContext } from "react";
import Link from "next/link";
import { FaCamera } from "react-icons/fa6";
import Navigations from "@/components/Navigations";
import { dashboard } from "@/Contexts/dashboard";
import { getBreadcrumbItems } from "@/utlies/getBreadcrumbItems";
import useTranslate from "@/Contexts/useTranslation";

function Head() {
  const { pathname, searchParams } = useContext(dashboard);
  const t = useTranslate();
  const navigationitems = getBreadcrumbItems(pathname, searchParams).map((item) =>
    item.name === "credits" ? { ...item, name: t.sideNav.credits } : item,
  );
  const pageKey = navigationitems[0]?.name?.toLowerCase().replace(/\s+/g, "_");

  function getBaseName(name) {
    if (!name) return "";
    const base = name.replace(" list", "").trim();
    if (base === "slides") return "slide";
    return base;
  }

  function canCreate(name) {
    const base = getBaseName(name);
    const allowed = [
      "product",
      "governorate",
      "place",
      "night",
      "event",
      "game",
      "user",
      "slide",
    ];
    return allowed.some((word) => base.includes(word));
  }

  function getCreateLink(currentPathname) {
    return currentPathname.split("?")[0] + "/form";
  }

  const cleanPath = (pathname || "").split("?")[0];
  const isGamesList = /\/dashboard\/games\/?$/.test(cleanPath);
  const showCreate =
    !pathname.includes("/form") &&
    !pathname.includes("/review") &&
    canCreate(pageKey) &&
    navigationitems[0];

  return (
    <div className="head">
      <Navigations items={navigationitems} container="no" isDashBoard />

      {showCreate || isGamesList ? (
        <div className="head-actions">
          {isGamesList ? (
            <Link href="/dashboard/games/review" className="main-button">
              <FaCamera /> {t.dashboard.gameReview.openReview}
            </Link>
          ) : null}
          {showCreate ? (
            <Link href={getCreateLink(pathname)} className="main-button">
              {t.head.create} {getBaseName(navigationitems[0]?.name)}
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export default Head;
