// Shared "you need to sign in" helpers.
// Guests hitting an action that needs an account are sent to the login page
// with the page they were on stored in ?redirect=, so RegisterClient can send
// them straight back after login / sign-up.

export const LOGIN_PATH = "/register";

/** Current path + query string, safe to call on the server (falls back to "/"). */
export const getCurrentPath = () => {
  if (typeof window === "undefined") return "/";
  const { pathname, search, hash } = window.location;
  return `${pathname}${search}${hash}` || "/";
};

/** Only allow same-site relative paths, never "//evil.com" or "https://…". */
export const safeRedirect = (value, fallback = "/") => {
  if (typeof value !== "string") return fallback;
  const v = value.trim();
  if (!v.startsWith("/") || v.startsWith("//") || v.startsWith("/\\")) {
    return fallback;
  }
  // Never bounce back to the login page itself
  if (v === LOGIN_PATH || v.startsWith(`${LOGIN_PATH}?`)) return fallback;
  return v;
};

/** "/register?redirect=%2Fplaces%2Fx" for the given (or current) path. */
export const loginHref = (path) => {
  const target = safeRedirect(path ?? getCurrentPath(), "/");
  return target === "/"
    ? LOGIN_PATH
    : `${LOGIN_PATH}?redirect=${encodeURIComponent(target)}`;
};

/** Navigate a guest to login, remembering where they were. */
export const goToLogin = (router, path) => {
  const href = loginHref(path);
  if (router?.push) router.push(href);
  else if (typeof window !== "undefined") window.location.href = href;
};
