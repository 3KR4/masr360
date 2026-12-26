"use client";
import "@/styles/components/header.css";
import "@/styles/dashboard/side-nav.css";

import React, { useState, useEffect, useContext } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

// Icons
import {
  FaHome,
  FaPlaceOfWorship,
  FaShoppingCart,
  FaUsers,
  FaMoon,
} from "react-icons/fa";
import { FaAngleLeft, FaChartPie, FaUser } from "react-icons/fa6";
import CoinIcon from "@/components/credits/CoinIcon";
import { RiGovernmentFill } from "react-icons/ri";
import { PiCardsFill } from "react-icons/pi";
import { FaHeadset } from "react-icons/fa";
import { MdEventNote, MdLogout, MdSunny } from "react-icons/md";
import { IoMenu, IoLanguage } from "react-icons/io5";
import { HiChartBar } from "react-icons/hi2";
import { TbCategoryPlus } from "react-icons/tb";

import { mainContext } from "@/Contexts/mainContext";
import useTranslate from "@/Contexts/useTranslation";
import { useAuth } from "@/Contexts/AuthContext";

const isPhone = () => window.matchMedia("(max-width: 640px)").matches;

function SideNav() {
  const pathname = usePathname();
  const { toggleLocale, theme, toggleTheme } = useContext(mainContext);
  const { user, logout } = useAuth();
  const t = useTranslate();

  const isLightTheme = theme === "light";
  const userName =
    user?.username ||
    user?.name ||
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    user?.email ||
    t.sideNav.admin;

  // ---------- Active link ----------
  const isActive = (paths) => {
    if (!Array.isArray(paths)) paths = [paths];
    return paths.includes(pathname);
  };

  // ---------- Open / Close nav ----------
  const [isNavOpen, setIsNavOpen] = useState(() => {
    if (typeof window === "undefined") return null;
    // phones start with the icons only: open, the menu takes half the page
    if (isPhone()) return false;
    const saved = localStorage.getItem("nav-open");
    return saved === null ? true : saved === "true";
  });

  useEffect(() => {
    if (isNavOpen !== null && !isPhone()) {
      localStorage.setItem("nav-open", isNavOpen ? "true" : "false");
    }
  }, [isNavOpen]);

  if (isNavOpen === null) return null;

  return (
    <div className={`side-nav ${isNavOpen ? "active" : ""}`}>
      {/* ---------- TOP NAV ---------- */}
      <ul onClick={(e) => e.target.closest("a") && isPhone() && setIsNavOpen(false)}>
        <li className="actions-btns" onClick={() => setIsNavOpen((p) => !p)}>
          <h4>{t.sideNav.menuRoutes}</h4>
          {isNavOpen ? (
            <FaAngleLeft className="menu-ico-close" />
          ) : (
            <IoMenu className="menu-ico" />
          )}
        </li>

        <NavLink
          href="/dashboard"
          active={isActive("/dashboard")}
          icon={<FaHome />}
          text={t.sideNav.overview}
        />

        <NavLink
          href="/dashboard/slides"
          active={isActive(["/dashboard/slides", "/dashboard/slieds", "/dashboard/slides/form"])}
          icon={<PiCardsFill />}
          text={t.sideNav.slides}
        />

        <NavLink
          href="/dashboard/users"
          active={isActive("/dashboard/users")}
          icon={<FaUsers />}
          text={t.sideNav.users}
        />

        <NavLink
          href="/dashboard/categories"
          active={isActive("/dashboard/categories")}
          icon={<TbCategoryPlus />}
          text={t.sideNav.categories || t.dashboard.tables.categories}
        />

        <NavLink
          href="/dashboard/governorates"
          active={isActive("/dashboard/governorates")}
          icon={<RiGovernmentFill />}
          text={t.sideNav.governorates}
        />

        <NavLink
          href="/dashboard/places"
          active={isActive("/dashboard/places")}
          icon={<FaPlaceOfWorship />}
          text={t.sideNav.places}
        />

        <NavLink
          href="/dashboard/nights"
          active={isActive("/dashboard/nights")}
          icon={<FaMoon />}
          text={t.sideNav.nights}
        />

        <NavLink
          href="/dashboard/events"
          active={isActive("/dashboard/events")}
          icon={<MdEventNote />}
          text={t.sideNav.events}
        />

        <NavLink
          href="/dashboard/games"
          active={isActive("/dashboard/games")}
          icon={<FaChartPie />}
          text={t.sideNav.games}
        />

        <NavLink
          href="/dashboard/orders"
          active={isActive("/dashboard/orders")}
          icon={<HiChartBar />}
          text={t.sideNav.orders}
        />

        <NavLink
          href="/dashboard/credits"
          active={isActive("/dashboard/credits")}
          icon={<CoinIcon />}
          text={t.sideNav.credits}
        />

        <NavLink
          href="/dashboard/products"
          active={isActive(["/dashboard/products", "/dashboard/products/form"])}
          icon={<FaShoppingCart />}
          text={t.sideNav.products}
        />

        <NavLink
          href="/dashboard/support"
          active={isActive("/dashboard/support")}
          icon={<FaHeadset />}
          text={t.sideNav.support}
        />
      </ul>

      {/* ---------- BOTTOM ---------- */}
      <ul>
        <li className="a a-user" title={userName}>
          <div className="hold">
            <h4 className="ellipsis" dir="auto">{userName}</h4>
            <FaUser />
          </div>
        </li>

        <li className="a" onClick={toggleTheme}>
          <div className="hold">
            <h4>{isLightTheme ? t.sideNav.darkTheme : t.sideNav.lightTheme}</h4>
            {isLightTheme ? <FaMoon /> : <MdSunny />}
          </div>
        </li>

        <li className="a" onClick={toggleLocale}>
          <div className="hold">
            <h4>{t.sideNav.switchLanguage}</h4>
            <IoLanguage />
          </div>
        </li>

        <li className="a danger" onClick={logout}>
          <div className="hold">
            <h4>{t.sideNav.logout}</h4>
            <MdLogout />
          </div>
        </li>
      </ul>
    </div>
  );
}

/* ---------- Reusable Nav Link ---------- */
function NavLink({ href, active, icon, text }) {
  return (
    <Link href={href} className={active ? "active a" : "a"}>
      <div className="hold">
        <h4>{text}</h4>
        {icon}
      </div>
    </Link>
  );
}

export default SideNav;
