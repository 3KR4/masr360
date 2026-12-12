// Game duration pattern: a number + a unit, stored on the API as a plain
// string ("3 weeks") so the backend keeps its free-text `expectedTime` field.
// The dashboard only ever writes values built here; older free-text values
// ("30m", "1h", "2 days") are still parsed when possible.

export const DURATION_UNITS = ["minute", "hour", "day", "week", "month"];

const UNIT_ALIASES = {
  m: "minute",
  min: "minute",
  mins: "minute",
  minute: "minute",
  minutes: "minute",
  h: "hour",
  hr: "hour",
  hrs: "hour",
  hour: "hour",
  hours: "hour",
  d: "day",
  day: "day",
  days: "day",
  w: "week",
  wk: "week",
  week: "week",
  weeks: "week",
  mo: "month",
  mon: "month",
  month: "month",
  months: "month",
};

// [one, two (dual), 3–10 (plural), 11+]
const AR_FORMS = {
  minute: ["دقيقة", "دقيقتين", "دقائق", "دقيقة"],
  hour: ["ساعة", "ساعتين", "ساعات", "ساعة"],
  day: ["يوم", "يومين", "أيام", "يوم"],
  week: ["أسبوع", "أسبوعين", "أسابيع", "أسبوع"],
  month: ["شهر", "شهرين", "شهور", "شهر"],
};

/** "3 weeks" | "30m" | "1h" -> { value: 3, unit: "week" }, or null if free text. */
export const parseDuration = (raw) => {
  const match = String(raw ?? "")
    .trim()
    .toLowerCase()
    .match(/^(\d+)\s*([a-z]+)$/);
  if (!match) return null;
  const unit = UNIT_ALIASES[match[2]];
  const value = Number(match[1]);
  if (!unit || !Number.isFinite(value) || value <= 0) return null;
  return { value, unit };
};

/** { value, unit } -> "3 weeks" / "3 أسابيع" */
export const formatDuration = ({ value, unit } = {}, locale = "EN") => {
  const n = Number(value);
  if (!n || !DURATION_UNITS.includes(unit)) return "";

  if (String(locale).toUpperCase() === "AR") {
    const [one, two, few, many] = AR_FORMS[unit];
    if (n === 1) return one;
    if (n === 2) return two;
    if (n >= 3 && n <= 10) return `${n} ${few}`;
    return `${n} ${many}`;
  }
  return `${n} ${unit}${n === 1 ? "" : "s"}`;
};

/** Localize a stored expectedTime; free text that doesn't parse is returned as-is. */
export const localizeDuration = (raw, locale = "EN") => {
  const parsed = parseDuration(raw);
  return parsed ? formatDuration(parsed, locale) : String(raw ?? "");
};
