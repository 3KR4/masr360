"use client";
import "@/styles/components/header.css";
import React, { useState, useEffect, useContext, useRef } from "react";
import { createPortal } from "react-dom";
import Image from "@/components/ui/AppImage";
import BrandLogo from "@/components/brand/BrandLogo";
import Link from "next/link";
import * as MdIcons from "react-icons/md";
import { mainContext } from "@/Contexts/mainContext";
import { IoMenu, IoClose, IoGameController } from "react-icons/io5";
import { FaRegMoon, FaSearch, FaRegUser } from "react-icons/fa";
import { IoIosClose } from "react-icons/io";
import { MdLogout, MdDashboard } from "react-icons/md";
import { usePathname, useRouter } from "next/navigation";
import { goToLogin, loginHref } from "@/utils/loginRedirect";
import {
  FaCartShopping,
  FaUser,
  FaAngleRight,
  FaAngleDown,
  FaHouse,
  FaHeadset,
} from "react-icons/fa6";

import MiniCart from "@/components/MiniCart";
import { navLinks } from "@/data/navLinks";
import useTranslate from "@/Contexts/useTranslation";
import { useAuth } from "@/Contexts/AuthContext";
import useCart from "@/hooks/client/useCart";
import { GrLanguage } from "react-icons/gr";
import { FiSun } from "react-icons/fi";

function Header() {
  const { toggleLocale, toggleTheme, screenSize, locale, theme } =
    useContext(mainContext);
  const t = useTranslate();
  const { user, logout, loading: authLoading, ready: authReady } = useAuth();
  const router = useRouter();
  const { carts } = useCart();

  const pathname = usePathname();

  // Game questions page (/games/[slug]) runs full-screen — no site header.
  const isGamePlay = /^\/games\/(?!preview(?:\/|$))[^/]+\/?$/.test(
    pathname || "",
  );

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    // The bottom nav shows on every mobile page (guests included), except the
    // full-screen game page.
    if (screenSize !== "large" && !isGamePlay) {
      document.body.classList.add("has-bottom-header");
    } else {
      document.body.classList.remove("has-bottom-header");
    }
    return () => {
      document.body.classList.remove("has-bottom-header");
    };
  }, [screenSize, isGamePlay]);

  const [activeNav, setActiveNav] = useState(null);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [searchActive, setSearchActive] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const mobileMenuRef = useRef(null);
  const searchRef = useRef(null);
  const searchInputRef = useRef(null);

  const bottomUserRef = useRef(null);
  const bottomCartRef = useRef(null);
  const [mobileUserMenuOpen, setMobileUserMenuOpen] = useState(false);
  const [mobileCartMenuOpen, setMobileCartMenuOpen] = useState(false);

  useEffect(() => {
    setActiveNav(null);
    setMobileUserMenuOpen(false);
    setMobileCartMenuOpen(false);
    setMobileMenu(false);
    setSearchActive(false);
  }, [pathname]);

  const getNavTitle = (titleObj) => {
    return titleObj[locale];
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        mobileMenuRef.current &&
        !mobileMenuRef.current.contains(event.target)
      ) {
        setMobileMenu(false);
      }
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setSearchActive(false);
      }
      if (
        bottomUserRef.current &&
        !bottomUserRef.current.contains(event.target)
      ) {
        setMobileUserMenuOpen(false);
      }
      if (
        bottomCartRef.current &&
        !bottomCartRef.current.contains(event.target)
      ) {
        setMobileCartMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (searchActive) {
      const timer = setTimeout(() => {
        if (searchInputRef.current) {
          searchInputRef.current.focus();
        }
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [searchActive]);

  const [openSubMenuIndex, setOpenSubMenuIndex] = useState(null);

  const toggleSubMenu = (index) => {
    setOpenSubMenuIndex((prev) => (prev === index ? null : index));
  };

  const nav = () => (
    <nav className="desktop-nav">
      <ul>
        {/* Dynamic Dropdown Menus */}
        {navLinks.map((x, index) => {
          const isMenu = Boolean(
            x.departments && x.departments.length > 0 && !x.disabled,
          );

          return (
            <li
              key={index}
              className={`${activeNav === index ? "active" : ""} ${isMenu ? "has-menu" : ""} ${x.disabled ? "disabled" : ""}`}
              onMouseEnter={() => {
                if (isMenu) {
                  setActiveNav(index);
                } else {
                  setActiveNav(null);
                }
              }}
            >
              {isMenu ? (
                <>
                  {getNavTitle(x.title)}
                  <FaAngleDown />
                </>
              ) : x.disabled ? (
                <span
                  className="page-route disabled-route"
                  title={locale === "AR" ? "قريباً" : "Coming Soon"}
                >
                  {getNavTitle(x.title)}
                </span>
              ) : (
                <Link className="page-route" href={x.link}>
                  {getNavTitle(x.title)}
                </Link>
              )}
            </li>
          );
        })}

        {/* Routes Menu */}
        {navLinks[activeNav]?.departments && !navLinks[activeNav]?.disabled ? (
          <div className="routs-menu">
            <div className="container">
              {navLinks[activeNav]?.departments?.map((dept, index) => {
                const Icon = dept.icon ? MdIcons[dept.icon] : null;
                return (
                  <div key={index}>
                    <h4>
                      {Icon && <Icon />}
                      <Link href={dept.link}>{dept.name[locale]}</Link>
                      <FaAngleRight className="arrow-right side-arrow" />
                    </h4>

                    {dept.categories && (
                      <ul>
                        {dept.categories.map((cat, idx) => (
                          <li key={idx}>{cat[locale]}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}

              <Link
                href={navLinks[activeNav]?.link || "/"}
                className="main-button back-light-animation"
              >
                {locale === "AR" ? "عرض الكل" : "See All"}
              </Link>
            </div>
          </div>
        ) : null}
      </ul>
    </nav>
  );

  const mobileNavDrawer = () => (
    <>
      <div
        className={`mobile-nav-backdrop ${mobileMenu ? "active" : ""}`}
        onClick={() => setMobileMenu(false)}
      />
      <div
        ref={mobileMenuRef}
        className={`mobile-nav-drawer backdrop-blur ${mobileMenu ? "active" : ""}`}
      >
        <div className="drawer-header">
          <Link
            href="/"
            onClick={() => setMobileMenu(false)}
            className="drawer-logo"
          >
            <BrandLogo variant="inline" alt={t.header.logo_alt} />
          </Link>
        </div>

        <div className="drawer-body">
          <ul className="drawer-nav-list">
            {navLinks.map((item, index) => {
              if (item.disabled) {
                return (
                  <li key={index} className="drawer-nav-item disabled">
                    <span
                      className="drawer-single-link disabled-route"
                      title={locale === "AR" ? "قريباً" : "Coming Soon"}
                    >
                      {getNavTitle(item.title)}
                    </span>
                  </li>
                );
              }

              const hasDepts = item.departments && item.departments.length > 0;
              const isOpen = openSubMenuIndex === index;

              return (
                <li key={index} className="drawer-nav-item">
                  {hasDepts ? (
                    <>
                      <div
                        className={`drawer-item-title ${isOpen ? "active" : ""}`}
                        onClick={() => toggleSubMenu(index)}
                      >
                        <span className="title-text">
                          {getNavTitle(item.title)}
                        </span>
                        <FaAngleDown
                          className={`arrow-icon ${isOpen ? "expanded" : ""}`}
                        />
                      </div>

                      <div
                        className="drawer-submenu-wrapper"
                        style={{
                          maxHeight: isOpen
                            ? `${(item.departments.length + 1) * 65 + 60}px`
                            : "0px",
                        }}
                      >
                        <ul className="drawer-submenu">
                          {item.departments.map((dept, dIdx) => {
                            const Icon = dept.icon ? MdIcons[dept.icon] : null;
                            return (
                              <li key={dIdx} className="submenu-item">
                                <Link
                                  href={dept.link || "/"}
                                  onClick={() => setMobileMenu(false)}
                                  className="submenu-link"
                                >
                                  {Icon && <Icon className="dept-icon" />}
                                  <span>{dept.name[locale]}</span>
                                </Link>

                                {dept.categories && (
                                  <ul className="categories-list">
                                    {dept.categories.map((cat, cIdx) => (
                                      <li key={cIdx}>
                                        <span>{cat[locale]}</span>
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </li>
                            );
                          })}

                          <li className="submenu-item see-all-item">
                            <Link
                              href={item.link || "/"}
                              onClick={() => setMobileMenu(false)}
                              className="main-button drawer-see-all"
                            >
                              {locale === "AR" ? "عرض الكل" : "See All"}
                            </Link>
                          </li>
                        </ul>
                      </div>
                    </>
                  ) : (
                    <Link
                      href={item.link || "/"}
                      onClick={() => setMobileMenu(false)}
                      className={`drawer-single-link ${pathname === item.link ? "active" : ""}`}
                    >
                      {getNavTitle(item.title)}
                    </Link>
                  )}
                </li>
              );
            })}

            {/* Support Link under About Us */}
            <li className="drawer-nav-item">
              <Link
                href="/support"
                onClick={() => setMobileMenu(false)}
                className={`drawer-single-link ${pathname === "/support" ? "active" : ""}`}
              >
                {t.header?.support || (locale === "AR" ? "الدعم" : "Support")}
              </Link>
            </li>

            {/* Logout, for signed-in users */}
            {user ? (
              <li className="drawer-nav-item">
                <button
                  type="button"
                  className="drawer-single-link drawer-logout"
                  onClick={() => {
                    setMobileMenu(false);
                    logout();
                  }}
                >
                  <MdLogout />
                  {t.header.logout}
                </button>
              </li>
            ) : null}
          </ul>
        </div>

        <div className="drawer-footer">
          <div className="drawer-pref">
            <span className="drawer-pref-label">
              <GrLanguage />
              {locale === "AR" ? "اللغة" : "Language"}
            </span>
            <div className="drawer-segment" role="group">
              <button
                type="button"
                className={locale === "EN" ? "active" : ""}
                aria-pressed={locale === "EN"}
                onClick={() => locale !== "EN" && toggleLocale()}
              >
                EN
              </button>
              <button
                type="button"
                className={locale === "AR" ? "active" : ""}
                aria-pressed={locale === "AR"}
                onClick={() => locale !== "AR" && toggleLocale()}
              >
                عربي
              </button>
            </div>
          </div>

          <div className="drawer-pref">
            <span className="drawer-pref-label">
              {theme === "light" ? <FiSun /> : <FaRegMoon />}
              {locale === "AR" ? "المظهر" : "Theme"}
            </span>
            <div className="drawer-segment" role="group">
              <button
                type="button"
                className={theme === "light" ? "active" : ""}
                aria-pressed={theme === "light"}
                aria-label={t.header.lightTheme}
                title={t.header.lightTheme}
                onClick={() => theme !== "light" && toggleTheme()}
              >
                <FiSun />
              </button>
              <button
                type="button"
                className={theme !== "light" ? "active" : ""}
                aria-pressed={theme !== "light"}
                aria-label={t.header.darkTheme}
                title={t.header.darkTheme}
                onClick={() => theme === "light" && toggleTheme()}
              >
                <FaRegMoon />
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );

  const bottomMobileHeader = () => {
    const isAdmin = user?.role === "admin";
    const isDashboardPage = pathname?.includes("dashboard");

    return (
      <div className="bottom-mobile-header backdrop-blur">
        <div className="bottom-nav-container">
          {/* 1. Home / Dashboard */}
          {isAdmin ? (
            isDashboardPage ? (
              <Link
                href="/"
                className={`bottom-nav-item ${pathname === "/" ? "active" : ""}`}
              >
                <FaHouse className="nav-icon" />
                <span>{locale === "AR" ? "الرئيسية" : "Home"}</span>
              </Link>
            ) : (
              <Link
                href="/dashboard"
                className={`bottom-nav-item ${isDashboardPage ? "active" : ""}`}
              >
                <MdDashboard className="nav-icon" />
                <span>{locale === "AR" ? "الداشبورد" : "Dashboard"}</span>
              </Link>
            )
          ) : (
            <Link
              href="/"
              className={`bottom-nav-item ${pathname === "/" ? "active" : ""}`}
            >
              <FaHouse className="nav-icon" />
              <span>{locale === "AR" ? "الرئيسية" : "Home"}</span>
            </Link>
          )}

          {/* 2. Account / User Menu */}
          <div
            className={`bottom-nav-item bottom-user-wrapper ${mobileUserMenuOpen ? "active" : ""}`}
            ref={bottomUserRef}
          >
            <button
              type="button"
              className="bottom-nav-btn"
              onClick={() => {
                setMobileCartMenuOpen(false);
                // Guests go straight to login and come back here afterwards
                if (!user) {
                  if (!authLoading) goToLogin(router);
                  return;
                }
                setMobileUserMenuOpen((prev) => !prev);
              }}
              aria-label={t.header.user_menu}
            >
              <FaUser className="nav-icon" />
              <span>{locale === "AR" ? "حسابي" : "Account"}</span>
            </button>

            {user && mobileUserMenuOpen && (
              <div
                className="bottom-menu-popup user-popup userMenu backdrop-blur"
                onClick={(e) => e.stopPropagation()}
              >
                {user ? (
                  <>
                    <div className="top">
                      <div className="user-name">{user?.username}</div>
                    </div>
                    <ul>
                      {/* Dashboard and Support links are omitted here in bottom mobile context as requested */}
                      {/*
                      <li>
                        <Link
                          href="/booking"
                          onClick={() => setMobileUserMenuOpen(false)}
                        >
                          {t.header.my_bookings}
                        </Link>
                      </li>
                      */}
                      <li>
                        <Link
                          href="/orders"
                          onClick={() => setMobileUserMenuOpen(false)}
                        >
                          {t.header.my_orders}
                        </Link>
                      </li>
                      <li>
                        <Link
                          href="/favorites"
                          onClick={() => setMobileUserMenuOpen(false)}
                        >
                          {t.header.favorites}
                        </Link>
                      </li>
                      <li className="lang not-link" onClick={toggleLocale}>
                        <GrLanguage />
                        {t.header.change_language}
                      </li>
                      <li
                        className="not-link danger"
                        onClick={() => {
                          logout();
                          setMobileUserMenuOpen(false);
                        }}
                      >
                        <MdLogout />
                        {t.header.logout}
                      </li>
                    </ul>
                  </>
                ) : (
                  <div className="bottom-logged-out-box">
                    <p>
                      {locale === "AR"
                        ? "مرحباً بك في مصر 360"
                        : "Welcome to M360"}
                    </p>
                    <Link
                      href={loginHref(pathname)}
                      className="main-button"
                      onClick={() => setMobileUserMenuOpen(false)}
                    >
                      {t.header.sign_up}
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 3. Play Game (Center FAB) */}
          <Link
            href="/games"
            className={`bottom-nav-item center-fab-item ${pathname?.includes("games") ? "active" : ""}`}
          >
            <div className="center-fab">
              <IoGameController className="fab-icon" />
            </div>
            <span>{locale === "AR" ? "لعب لعبة" : "Play Game"}</span>
          </Link>

          {/* 4. Cart */}
          <div
            className={`bottom-nav-item bottom-cart-wrapper ${mobileCartMenuOpen ? "active" : ""}`}
            ref={bottomCartRef}
          >
            <button
              type="button"
              className="bottom-nav-btn"
              onClick={() => {
                setMobileUserMenuOpen(false);
                if (!user) {
                  if (!authLoading) goToLogin(router);
                  return;
                }
                setMobileCartMenuOpen((prev) => !prev);
              }}
              aria-label={t.header.cart}
            >
              <div className="icon-with-badge">
                <FaCartShopping className="nav-icon" />
                {carts?.length > 0 && (
                  <span className="cart-badge">{carts.length}</span>
                )}
              </div>
              <span>{locale === "AR" ? "السلة" : "Cart"}</span>
            </button>

            {user && mobileCartMenuOpen && (
              <div
                className="bottom-menu-popup cart-popup"
                onClick={(e) => e.stopPropagation()}
              >
                <MiniCart />
              </div>
            )}
          </div>

          {/* 5. Support / Contact */}
          <Link
            href="/support"
            className={`bottom-nav-item ${pathname === "/support" ? "active" : ""}`}
          >
            <FaHeadset className="nav-icon" />
            <span>{locale === "AR" ? "الدعم" : "Support"}</span>
          </Link>
        </div>
      </div>
    );
  };

  if (isGamePlay) return null;

  return (
    <header
      onMouseLeave={() => {
        setActiveNav(null);
      }}
      // account buttons stay invisible until the saved session is read, so a
      // signed-in visitor never sees "Sign up" flash in the server HTML
      className={`backdrop-blur ${authReady ? "" : "auth-pending"}`}
    >
      <div className="container">
        <Link href="/" className="logo">
          <BrandLogo variant="inline" alt={t.header.logo_alt} priority />
        </Link>

        {screenSize === "large" && nav()}
        <div className="actions-btns">
          <div className="search-wrapper" ref={searchRef}>
            <button
              type="button"
              className={`btn search ${searchActive ? "active" : ""}`}
              onClick={() => {
                setSearchActive((prev) => {
                  const next = !prev;
                  if (next) {
                    setTimeout(() => {
                      searchInputRef.current?.focus();
                    }, 60);
                  }
                  return next;
                });
              }}
              aria-label={t.header.search}
            >
              {searchActive ? (
                <IoIosClose className="close" title={t.header.close_search} />
              ) : (
                <FaSearch title={t.header.search} />
              )}
            </button>

            <div
              className={`searchMenu menu backdrop-blur ${searchActive ? "active" : ""}`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="top">
                <FaSearch className="search-icon-inside" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    locale === "AR"
                      ? "ابحث عن أي شيء في مصر 360..."
                      : "Search anything in M360..."
                  }
                  autoFocus={searchActive}
                />
                <button
                  type="button"
                  className="clear-btn"
                  onClick={() => setSearchQuery("")}
                  title={locale === "AR" ? "مسح" : "Clear"}
                >
                  <IoIosClose onClick={() => setSearchActive(false)} />
                </button>
              </div>

              <div className="search-content">
                {searchQuery.trim().length < 3 ? (
                  <p className="search-info">
                    {locale === "AR"
                      ? "ستظهر نتائج بحثك هنا"
                      : "Your search results will appear here."}
                  </p>
                ) : (
                  <div className="search-results-list">
                    <Link href={""} onClick={() => setSearchActive(false)}>
                      {t.header?.search_results?.private_events ||
                        "الفعاليات الخاصة"}
                    </Link>
                    <Link href={""} onClick={() => setSearchActive(false)}>
                      {t.header?.search_results?.night_tours || "جولات الليل"}
                    </Link>
                    <Link href={""} onClick={() => setSearchActive(false)}>
                      {t.header?.search_results?.dinner_cruises ||
                        "رحلات العشاء النيلية"}
                    </Link>
                    <Link
                      className="main-button see-more-btn"
                      href={""}
                      onClick={() => setSearchActive(false)}
                    >
                      {t.header?.search_results?.see_more ||
                        "عرض المزيد من النتائج"}
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
          {user ? (
            <>
              <button className="btn cart desktop-only-action">
                <FaCartShopping title={t.header.cart} />
                {carts?.length > 0 && (
                  <span
                    key={carts.length}
                    className="header-cart-badge"
                    aria-label={`${carts.length}`}
                  >
                    {carts.length > 99 ? "99+" : carts.length}
                  </span>
                )}
                <MiniCart />
              </button>
              <button className="btn user desktop-only-action">
                <FaUser title={t.header.user_menu} />
                <div className="userMenu menu backdrop-blur">
                  <div className="top">
                    <div className="user-name">{user?.username}</div>
                  </div>
                  <ul>
                    {user?.role === "admin" && (
                      <li>
                        <Link href={`/dashboard`}>
                          {t.header.open_dashboard}
                        </Link>
                      </li>
                    )}
                    {/*
                    <li>
                      <Link href={`/booking`}>{t.header.my_bookings}</Link>
                    </li>
                    */}
                    <li>
                      <Link href={`/orders`}>{t.header.my_orders}</Link>
                    </li>
                    <li>
                      <Link href={`/favorites`}>{t.header.favorites}</Link>
                    </li>
                    <li>
                      <Link href={`/support`}>{t.header.support}</Link>
                    </li>

                    <li className="lang not-link" onClick={toggleLocale}>
                      <GrLanguage />
                      {t.header.change_language}
                    </li>

                    <li className="lang not-link" onClick={toggleTheme}>
                      {theme === "light" ? <FaRegMoon /> : <FiSun />}
                      {theme === "light"
                        ? t.header.darkTheme
                        : t.header.lightTheme}
                    </li>

                    <li className="not-link danger" onClick={logout}>
                      <MdLogout />
                      {t.header.logout}
                    </li>
                  </ul>
                </div>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="btn icon-action pref-lang"
                onClick={toggleLocale}
                title={t.header.change_language}
                aria-label={t.header.change_language}
              >
                <GrLanguage />
              </button>

              <button
                type="button"
                className="btn icon-action pref-theme"
                onClick={toggleTheme}
                title={
                  theme === "light" ? t.header.darkTheme : t.header.lightTheme
                }
                aria-label={
                  theme === "light" ? t.header.darkTheme : t.header.lightTheme
                }
              >
                {theme === "light" ? (
                  <FaRegMoon key="moon" />
                ) : (
                  <FiSun key="sun" />
                )}
              </button>

              <Link
                href={loginHref(pathname)}
                className="signup-btn"
                title={t.header.sign_up}
                aria-label={t.header.sign_up}
              >
                <span className="desktop-signup-text main-button back-light-animation sign_up">
                  {t.header.sign_up}
                </span>
                <span className="mobile-signup-icon">
                  <FaRegUser />
                </span>
              </Link>
            </>
          )}
          {screenSize !== "large" && (
            <button
              type="button"
              className="btn icon-action mobile-lang"
              onClick={toggleLocale}
              title={t.header.change_language}
              aria-label={t.header.change_language}
            >
              <GrLanguage />
            </button>
          )}
          {screenSize !== "large" && (
            <div className="menuHandler">
              {!mobileMenu ? (
                <IoMenu
                  className="menu-ico"
                  onClick={() => setMobileMenu(true)}
                />
              ) : (
                <IoClose
                  className="menu-ico-close"
                  onClick={() => setMobileMenu(false)}
                />
              )}
            </div>
          )}
        </div>
      </div>
      {screenSize !== "large" &&
        mounted &&
        createPortal(mobileNavDrawer(), document.body)}
      {screenSize !== "large" &&
        mounted &&
        createPortal(bottomMobileHeader(), document.body)}
    </header>
  );
}

export default Header;
