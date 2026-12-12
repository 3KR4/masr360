// Each step gives the player three tries. The UI names them by order
// (first / second / last) instead of "attempt 1 of 3", and each has its own
// color (see .try-chip in styles/globals.css).

export const MAX_TRIES = 3;
export const TRY_KEYS = ["first", "second", "last"];
// Share of the step's coins won on each try (matches the backend tiers)
export const TRY_PERCENTS = [100, 60, 20];

/** Try number (1..3) -> "first" | "second" | "last" */
export const getTryKey = (tryNumber) =>
  TRY_KEYS[Math.min(Math.max(Number(tryNumber) || 1, 1), MAX_TRIES) - 1];

/** Translated name for a try number, e.g. "Second try" / "تاني محاولة" */
export const getTryLabel = (g, tryNumber) => g?.[`try_${getTryKey(tryNumber)}`] || "";

/**
 * Phrase for a try, by context:
 *  "from" -> solved on it:            "From first try" / "من أول محاولة"
 *  "this" -> sent on it, not decided: "This is the first try" / "دي أول محاولة"
 */
export const getTryPhrase = (g, kind, tryNumber) =>
  g?.[`try_${kind}_${getTryKey(tryNumber)}`] || getTryLabel(g, tryNumber);
