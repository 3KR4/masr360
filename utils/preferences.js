/**
 * Visitor preferences shared by the server and the browser.
 *
 * Language and theme live in cookies (as well as localStorage) so the server
 * can render the page in the visitor's language and theme straight away,
 * instead of sending an empty page and waiting for the browser to read
 * localStorage. The last measured screen size is kept the same way, so the
 * server renders the right header (mobile / desktop) on repeat visits.
 */

export const LOCALE_COOKIE = "m360_locale";
export const THEME_COOKIE = "m360_theme";
export const SCREEN_COOKIE = "m360_screen";

const ONE_YEAR = 60 * 60 * 24 * 365;

export const normalizeLocale = (value) => (value === "AR" ? "AR" : "EN");
export const normalizeTheme = (value) => (value === "dark" ? "dark" : "light");
export const normalizeScreenSize = (value) =>
  value === "small" || value === "med" || value === "large" ? value : null;

/** Same breakpoints the site always used. */
export const screenSizeFromWidth = (width) => {
  if (width < 768) return "small";
  if (width < 992) return "med";
  return "large";
};

/** Best guess before the browser has measured anything (first visit). */
export const screenSizeFromUserAgent = (userAgent = "", mobileHint = "") => {
  if (mobileHint === "?1") return "small";
  if (/iPad|Tablet|PlayBook|Silk|Kindle/i.test(userAgent)) return "med";
  if (/Mobi|iPhone|iPod|Android.*Mobile|Opera Mini|IEMobile/i.test(userAgent)) return "small";
  if (/Android/i.test(userAgent)) return "med";
  return "large";
};

/** Browser only. */
export const writePreferenceCookie = (name, value) => {
  try {
    document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
  } catch {
    // cookies blocked: the page still works, it just renders the default first
  }
};

/**
 * Server only: reads the preferences from the request (Next.js cookies() and
 * headers() results).
 */
export const readRequestPreferences = (cookieStore, headerList) => {
  const locale = normalizeLocale(cookieStore.get(LOCALE_COOKIE)?.value);
  const theme = normalizeTheme(cookieStore.get(THEME_COOKIE)?.value);
  const screenSize =
    normalizeScreenSize(cookieStore.get(SCREEN_COOKIE)?.value) ||
    screenSizeFromUserAgent(
      headerList.get("user-agent") || "",
      headerList.get("sec-ch-ua-mobile") || "",
    );
  return { locale, theme, screenSize };
};

/**
 * Runs in <head> before the first paint. Visitors who chose Arabic or the
 * dark theme before these cookies existed only have them in localStorage:
 * copy them into cookies and reload once, so this and every later page comes
 * from the server already in their language and theme (a one-time step).
 * Guarded so it can never loop when cookies are blocked.
 */
export const PREFERENCES_SCRIPT = `try{var ls=localStorage,g=function(n){var m=document.cookie.match(new RegExp("(?:^|; )"+n+"=([^;]*)"));return m?decodeURIComponent(m[1]):null},w=function(n,v){document.cookie=n+"="+encodeURIComponent(v)+"; path=/; max-age=${ONE_YEAR}; samesite=lax"},l=ls.getItem("locale")==="AR"?"AR":"EN",t=ls.getItem("theme_chosen")==="true"&&ls.getItem("theme")==="dark"?"dark":"light",cl=g("${LOCALE_COOKIE}"),ct=g("${THEME_COOKIE}"),d=document.documentElement,sl=d.getAttribute("lang")==="AR"?"AR":"EN",st=d.getAttribute("data-theme")==="dark"?"dark":"light",r=false;if(cl===null){w("${LOCALE_COOKIE}",l);if(l!==sl)r=true}if(ct===null){w("${THEME_COOKIE}",t);if(t!==st)r=true}if(r&&!sessionStorage.getItem("m360_pref_sync")&&g("${LOCALE_COOKIE}")!==null){sessionStorage.setItem("m360_pref_sync","1");location.reload()}}catch(e){}`;
