"use client";
import "@/styles/components/header.css";
// 2026-12 redesign layer (rollback = delete this import + the file)
import "@/styles/components/header-modern.css";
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
  FaBoxOpen,
  FaHeart,
  FaArrowRight,
} from "react-icons/fa6";

import MiniCart from "@/components/MiniCart";
import CreditsLink from "@/components/credits/CreditsLink";
import { getAll as getProducts } from "@/services/porducts/products.service";
import { normalizeProduct } from "@/services/normalizers/productNormalizer";
import { navLinks } from "@/data/navLinks";
import useTranslate from "@/Contexts/useTranslation";
import { useAuth } from "@/Contexts/AuthContext";
import useCart from "@/hooks/client/useCart";
import { GrLanguage } from "react-icons/gr";
import { FiSun } from "react-icons/fi";

// short line under each mega-menu title, keyed by the menu's "see all" link
const NAV_BLURBS = {
  "/discover": {
    EN: "Pick a governorate and dive into its landmarks, nights and stories.",
    AR: "اختر محافظة واكتشف معالمها ولياليها وحكاياتها.",
  },
  "/places": {
    EN: "Iconic landmarks, museums and hidden gems across Egypt.",
    AR: "أشهر المعالم والمتاحف والكنوز الخفية في كل مصر.",
  },
  "/marketplace": {
    EN: "Handmade pieces by Egyptian artisans. Pick a category or browse them all.",
    AR: "قطع يدوية من صنع حرفيين مصريين. اختر فئة أو تصفّح كل المنتجات.",
  },
};
const MARKET_LINK = "/marketplace";
const NAV_ICON = {
  "/discover": "MdOutlineMap",
  "/places": "MdAccountBalance",
  "/marketplace": "MdStorefront",
  "/games": "MdSportsEsports",
  "/about": "MdInfoOutline",
  "/support": "MdSupportAgent",
};
const NAV_FALLBACK_ICON = {
  "/discover": "MdLocationCity",
  "/places": "MdAccountBalance",
};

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

  // Marketplace menu: the categories that actually hold products, read from
  // the product list (the API has no per-category count). Loaded the first
  // time the pointer reaches the nav, once per language.
  const [marketCats, setMarketCats] = useState(null); // { locale, items }
  const marketReq = useRef(null);
  const loadMarketCats = () => {
    if (marketReq.current === locale) return;
    const lang = locale;
    marketReq.current = lang;
    getProducts({ page: 1, limit: 100, lang })
      .then((res) => {
        const groups = new Map();
        (res?.products || []).map(normalizeProduct).forEach((p) => {
          const id = p.category;
          if (!id || typeof id !== "string") return;
          const name =
            p.categoryTranslations?.[lang]?.name ||
            p.categoryTranslations?.[lang.toLowerCase()]?.name ||
            p.categoryName ||
            "";
          if (!name) return;
          const g = groups.get(id) || { id, name, icon: p.categoryIcon, count: 0 };
          g.count += 1;
          groups.set(id, g);
        });
        setMarketCats({
          locale: lang,
          items: [...groups.values()].sort((a, b) => b.count - a.count),
        });
      })
      .catch(() => {
        marketReq.current = null;
      });
  };
  const marketItems =
    marketCats?.locale === locale ? marketCats.items : null; // null = loading

  const countLabel = (n) =>
    locale === "AR"
      ? `${n} ${n >= 3 && n <= 10 ? "منتجات" : "منتج"}`
      : `${n} ${n === 1 ? "product" : "products"}`;

  const isMenuItem = (x) =>
    Boolean(
      x &&
        !x.disabled &&
        (x.link === MARKET_LINK || (x.departments && x.departments.length > 0)),
    );

  const renderMenu = () => {
    const x = navLinks[activeNav];
    if (!isMenuItem(x)) return null;
    const isMarket = x.link === MARKET_LINK;
    const items = isMarket
      ? marketItems?.map((c) => ({
          key: c.id,
          href: `${MARKET_LINK}?category=${c.id}&catLabel=${encodeURIComponent(c.name)}`,
          name: c.name,
          emoji: c.icon,
          meta: countLabel(c.count),
        }))
      : x.departments.map((dept, i) => ({
          key: i,
          href: dept.link || "/",
          name: dept.name[locale],
          badge: dept.badge,
          meta: dept.governorate?.[locale],
          Icon: MdIcons[dept.icon || NAV_FALLBACK_ICON[x.link] || "MdPlace"],
        }));

    return (
      <div className="routs-menu rm">
        <div className="container" key={activeNav}>
          <div className="rm-intro">
            <span className="rm-kicker">
              {locale === "AR" ? "استكشف" : "Explore"}
            </span>
            <h4>{getNavTitle(x.title)}</h4>
            {NAV_BLURBS[x.link] && <p>{NAV_BLURBS[x.link][locale]}</p>}
            <Link href={x.link || "/"} className="rm-all">
              {isMarket
                ? locale === "AR"
                  ? "كل المنتجات"
                  : "See all products"
                : locale === "AR"
                  ? "عرض الكل"
                  : "See all"}
              <FaArrowRight aria-hidden="true" />
            </Link>
          </div>

          <div className="rm-grid">
            {items == null
              ? [0, 1, 2].map((i) => (
                  <span key={i} className="rm-item rm-skel" style={{ "--i": i }}>
                    <span className="rm-ico" />
                    <span className="rm-name">
                      <i />
                      <i />
                    </span>
                  </span>
                ))
              : items.length === 0
                ? (
                    <p className="rm-empty">
                      {locale === "AR"
                        ? "قطع جديدة في الطريق."
                        : "New pieces are on the way."}
                    </p>
                  )
                : items.map((it, index) => (
                    <Link
                      key={it.key}
                      href={it.href}
                      className="rm-item"
                      style={{ "--i": index }}
                      onClick={() => setActiveNav(null)}
                    >
                      <span
                        className={`rm-ico${it.badge ? " is-badge" : ""}`}
                        aria-hidden="true"
                      >
                        {it.badge ? (
                          <Image
                            src={`/brand/badges/${it.badge}-icon.webp`}
                            alt=""
                            width={48}
                            height={48}
                          />
                        ) : it.Icon ? (
                          <it.Icon />
                        ) : it.emoji ? (
                          <b>{it.emoji}</b>
                        ) : (
                          <MdIcons.MdStorefront />
                        )}
                      </span>
                      <span className="rm-name">
                        {it.name}
                        {it.meta && <small>{it.meta}</small>}
                      </span>
                      <FaAngleRight className="rm-arrow" aria-hidden="true" />
                    </Link>
                  ))}
          </div>
        </div>
      </div>
    );
  };

  const nav = () => (
    <nav className="desktop-nav" onMouseEnter={loadMarketCats}>
      <ul>
        {/* Dynamic Dropdown Menus */}
        {navLinks.map((x, index) => {
          const isMenu = isMenuItem(x);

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
        {renderMenu()}
      </ul>
    </nav>
  );

  // ---------- mobile drawer ----------
  const closeDrawer = () => setMobileMenu(false);
  const isActivePath = (href) =>
    href === "/" ? pathname === "/" : Boolean(pathname?.startsWith(href));

  const drawerSub = (item) => {
    const isMarket = item.link === MARKET_LINK;
    if (isMarket) {
      if (marketItems == null) {
        return (
          <div className="md-cats">
            {[0, 1, 2].map((i) => (
              <span key={i} className="md-cat md-skel" />
            ))}
          </div>
        );
      }
      return (
        <div className="md-cats">
          {marketItems.map((c) => (
            <Link
              key={c.id}
              href={`${MARKET_LINK}?category=${c.id}&catLabel=${encodeURIComponent(c.name)}`}
              className="md-cat"
              onClick={closeDrawer}
            >
              <b aria-hidden="true">{c.icon || "🛍️"}</b>
              <span>
                {c.name}
                <small>{countLabel(c.count)}</small>
              </span>
            </Link>
          ))}
        </div>
      );
    }
    const isGovs = item.link === "/discover";
    return (
      <div className={isGovs ? "md-govs" : "md-places"}>
        {item.departments.map((dept, i) => (
          <Link
            key={i}
            href={dept.link || "/"}
            className={isGovs ? "md-gov" : "md-place"}
            onClick={closeDrawer}
          >
            {dept.badge ? (
              <Image
                src={`/brand/badges/${dept.badge}-icon.webp`}
                alt=""
                width={48}
                height={48}
              />
            ) : (
              <span className="md-dot" aria-hidden="true" />
            )}
            <span>
              {dept.name[locale]}
              {!isGovs && dept.governorate?.[locale] && (
                <small>{dept.governorate[locale]}</small>
              )}
            </span>
          </Link>
        ))}
      </div>
    );
  };

  const mobileNavDrawer = () => {
    const rows = [
      ...navLinks.filter((x) => !x.disabled),
      { title: { EN: "Support", AR: "الدعم" }, link: "/support" },
    ];
    return (
      <>
        <div
          className={`mobile-nav-backdrop ${mobileMenu ? "active" : ""}`}
          onClick={closeDrawer}
        />
        <div
          ref={mobileMenuRef}
          className={`mobile-nav-drawer md ${mobileMenu ? "active" : ""}`}
          role="dialog"
          aria-modal="true"
          aria-label={locale === "AR" ? "القائمة" : "Menu"}
        >
          <div className="md-head">
            <Link href="/" onClick={closeDrawer} className="md-logo">
              <BrandLogo variant="inline" alt={t.header.logo_alt} />
            </Link>
            <button
              type="button"
              className="md-close"
              onClick={closeDrawer}
              aria-label={locale === "AR" ? "إغلاق" : "Close"}
            >
              <IoClose />
            </button>
          </div>

          <div className="md-body">
            {user ? (
              <div className="md-user md-row" style={{ "--i": 0 }}>
                <div className="md-user-id">
                  <span className="md-avatar" aria-hidden="true">
                    {(user?.username || "?").trim().charAt(0).toUpperCase()}
                  </span>
                  <div>
                    <strong>{user?.username}</strong>
                    {user?.email && <small>{user.email}</small>}
                  </div>
                </div>
                <CreditsLink onClick={closeDrawer} />
                <div className="md-quick">
                  {user?.role === "admin" && (
                    <Link href="/dashboard" onClick={closeDrawer}>
                      <MdDashboard />
                      {locale === "AR" ? "الداشبورد" : "Dashboard"}
                    </Link>
                  )}
                  <Link href="/orders" onClick={closeDrawer}>
                    <FaBoxOpen />
                    {t.header.my_orders}
                  </Link>
                  <Link href="/favorites" onClick={closeDrawer}>
                    <FaHeart />
                    {t.header.favorites}
                  </Link>
                </div>
              </div>
            ) : authReady ? (
              <div className="md-guest md-row" style={{ "--i": 0 }}>
                <p>
                  {locale === "AR"
                    ? "سجّل دخولك عشان تحفظ المفضلة وتتابع طلباتك وتجمع البادجات."
                    : "Sign in to save favourites, track orders and collect badges."}
                </p>
                <Link
                  href={loginHref(pathname)}
                  className="md-guest-btn"
                  onClick={closeDrawer}
                >
                  <FaRegUser />
                  {t.header.sign_up}
                </Link>
              </div>
            ) : null}

            <ul className="md-nav">
              {rows.map((item, index) => {
                const hasSub =
                  item.link === MARKET_LINK ||
                  (item.departments && item.departments.length > 0);
                const isOpen = openSubMenuIndex === index;
                const Icon = MdIcons[NAV_ICON[item.link] || "MdChevronRight"];
                const active = isActivePath(item.link);
                return (
                  <li
                    key={item.link}
                    className={`md-row${isOpen ? " is-open" : ""}${active ? " is-active" : ""}`}
                    style={{ "--i": index + 1 }}
                  >
                    {hasSub ? (
                      <button
                        type="button"
                        className="md-link"
                        aria-expanded={isOpen}
                        onClick={() => toggleSubMenu(index)}
                      >
                        <span className="md-ico" aria-hidden="true">
                          {Icon && <Icon />}
                        </span>
                        <span className="md-label">{getNavTitle(item.title)}</span>
                        <FaAngleDown className="md-caret" aria-hidden="true" />
                      </button>
                    ) : (
                      <Link
                        href={item.link || "/"}
                        className="md-link"
                        onClick={closeDrawer}
                        aria-current={active ? "page" : undefined}
                      >
                        <span className="md-ico" aria-hidden="true">
                          {Icon && <Icon />}
                        </span>
                        <span className="md-label">{getNavTitle(item.title)}</span>
                        <FaAngleRight className="md-go" aria-hidden="true" />
                      </Link>
                    )}

                    {hasSub && (
                      <div className="md-sub" inert={!isOpen}>
                        <div className="md-sub-inner">
                          {drawerSub(item)}
                          <Link
                            href={item.link || "/"}
                            className="md-all"
                            onClick={closeDrawer}
                          >
                            {item.link === MARKET_LINK
                              ? locale === "AR"
                                ? "كل المنتجات"
                                : "See all products"
                              : locale === "AR"
                                ? "عرض الكل"
                                : "See all"}
                            <FaArrowRight aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="md-foot">
            <div className="md-prefs">
              <div className="drawer-segment" role="group" aria-label={locale === "AR" ? "اللغة" : "Language"}>
                <GrLanguage className="md-seg-ico" aria-hidden="true" />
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
              <div className="drawer-segment" role="group" aria-label={locale === "AR" ? "المظهر" : "Theme"}>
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
            {user && (
              <button
                type="button"
                className="md-logout"
                onClick={() => {
                  closeDrawer();
                  logout();
                }}
              >
                <MdLogout />
                {t.header.logout}
              </button>
            )}
          </div>
        </div>
      </>
    );
  };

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
                    <CreditsLink onClick={() => setMobileUserMenuOpen(false)} />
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
                {searchQuery && (
                  <button
                    type="button"
                    className="clear-btn"
                    onClick={() => {
                      setSearchQuery("");
                      searchInputRef.current?.focus();
                    }}
                    title={locale === "AR" ? "مسح" : "Clear"}
                    aria-label={locale === "AR" ? "مسح" : "Clear"}
                  >
                    <IoIosClose />
                  </button>
                )}
              </div>

              <div className="search-content">
                {searchQuery.trim().length < 3 ? (
                  <>
                    <p className="search-info">
                      {locale === "AR"
                        ? "اكتب 3 حروف على الأقل للبحث"
                        : "Type at least 3 letters to search"}
                    </p>
                    <div className="sm-quick">
                      <span className="sm-quick-label">
                        {locale === "AR" ? "تصفّح سريع" : "Quick browse"}
                      </span>
                      <div className="sm-chips">
                        {[
                          ["/discover", "المحافظات", "Governorates"],
                          ["/places", "المزارات", "Places"],
                          ["/marketplace", "المتجر", "Marketplace"],
                          ["/games", "الألعاب", "Games"],
                        ].map(([href, ar, en]) => (
                          <Link
                            key={href}
                            href={href}
                            onClick={() => setSearchActive(false)}
                          >
                            {locale === "AR" ? ar : en}
                          </Link>
                        ))}
                      </div>
                    </div>
                  </>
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
              <div
                className="btn cart desktop-only-action"
                tabIndex={0}
                aria-label={t.header.cart}
              >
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
              </div>
              <div
                className="btn user desktop-only-action"
                tabIndex={0}
                aria-label={t.header.user_menu}
              >
                <FaUser title={t.header.user_menu} />
                <div className="userMenu menu backdrop-blur um">
                  <div className="um-head">
                    <span className="um-avatar" aria-hidden="true">
                      {(user?.username || "?").trim().charAt(0).toUpperCase()}
                    </span>
                    <div className="um-id">
                      <strong>{user?.username}</strong>
                      {user?.email && <small>{user.email}</small>}
                    </div>
                  </div>
                  <CreditsLink />
                  <ul className="um-list">
                    {user?.role === "admin" && (
                      <li>
                        <Link className="um-item" href={`/dashboard`}>
                          <MdDashboard />
                          {t.header.open_dashboard}
                        </Link>
                      </li>
                    )}
                    <li>
                      <Link className="um-item" href={`/orders`}>
                        <FaBoxOpen />
                        {t.header.my_orders}
                      </Link>
                    </li>
                    <li>
                      <Link className="um-item" href={`/favorites`}>
                        <FaHeart />
                        {t.header.favorites}
                      </Link>
                    </li>
                    <li>
                      <Link className="um-item" href={`/support`}>
                        <FaHeadset />
                        {t.header.support}
                      </Link>
                    </li>
                  </ul>
                  <div className="um-prefs">
                    <button
                      type="button"
                      className="um-pref"
                      onClick={toggleLocale}
                      title={t.header.change_language}
                    >
                      <GrLanguage />
                      <span>{locale === "AR" ? "English" : "العربية"}</span>
                    </button>
                    <button
                      type="button"
                      className="um-pref"
                      onClick={toggleTheme}
                    >
                      {theme === "light" ? <FaRegMoon /> : <FiSun />}
                      <span>
                        {theme === "light"
                          ? t.header.darkTheme
                          : t.header.lightTheme}
                      </span>
                    </button>
                  </div>
                  <button
                    type="button"
                    className="um-logout"
                    onClick={logout}
                  >
                    <MdLogout />
                    {t.header.logout}
                  </button>
                </div>
              </div>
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
                  onClick={() => {
                    loadMarketCats();
                    setMobileMenu(true);
                  }}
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
