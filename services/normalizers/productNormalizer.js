import { localizeDuration } from "@/utils/duration";
import { sizeCloudinaryImage } from "@/utils/cloudinary";

const extractImages = (imgs) => {
  if (!imgs || !Array.isArray(imgs)) return [];
  return imgs
    .map((img) => {
      if (typeof img === "string") return img;
      if (img?.url) return img.url;
      return null;
    })
    .filter(Boolean)
    .map((url) => sizeCloudinaryImage(url));
};

export const getLocalizedSpecifications = (specs, locale = "EN") => {
  if (!specs) return [];

  if (Array.isArray(specs)) {
    return specs.filter((s) => s && (s.key || s.value));
  }

  if (typeof specs !== "object") return [];

  const active = String(locale || "EN").toUpperCase();
  const fallback = active === "AR" ? "EN" : "AR";

  if (specs.EN || specs.AR) {
    const targetObj = specs[active] || specs[fallback] || {};
    if (typeof targetObj === "object" && !Array.isArray(targetObj)) {
      return Object.entries(targetObj).map(([key, value]) => ({
        key,
        value: typeof value === "object" ? JSON.stringify(value) : String(value ?? ""),
      }));
    }
    return [];
  }

  return Object.entries(specs).map(([key, value]) => ({
    key,
    value: typeof value === "object" ? JSON.stringify(value) : String(value ?? ""),
  }));
};

/** tags arrive as an array, a JSON string or a comma list (used for SEO keywords) */
export const parseTags = (tags) => {
  if (Array.isArray(tags)) return tags.map(String).filter(Boolean);
  if (typeof tags !== "string" || !tags.trim()) return [];
  try {
    const parsed = JSON.parse(tags);
    if (Array.isArray(parsed)) return parsed.map(String).filter(Boolean);
  } catch {
    // not JSON: fall through to a plain list
  }
  return tags
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
};

export const normalizeProduct = (p) => ({
  id: p._id,
  name: p.name,
  images: extractImages(p.imgs),
  price: p.price,
  sale: p.discount,
  category: p.category?._id || p.category,
  categoryName: p.category?.name,
  categoryIcon: p.category?.icon || "",
  categoryTranslations: p.category?.translations || null,
  // the list endpoint looks the sub category up (an object); others send an id
  subCategory: p.subCategory?._id || p.subCategory || null,
  subCategoryName: p.subCategory?.name || "",
  subCategoryIcon: p.subCategory?.icon || "",
  subCategoryTranslations: p.subCategory?.translations || null,
  rate: p.avgRating,
  reviewsCount: p.reviewsCount,
  priceAfterDiscount: p.priceAfterDiscount,
  description: p.desc,
  stock: p.quantity,
  specifications: p.specifications || null,
  tags: p.tags,
  translations: p.translations,
  createdAt: p.createdAt,
  cartItem: p.cartItem || null,
});

export const normalizeCartItem = (item) => {
  const p = item.product;
  return {
    id: p._id,
    name: p.name,
    desc: p.desc,
    images: extractImages(p.imgs),
    price: p.price,
    discount: p.discount,
    sale: p.discount,
    quantity: item.cartQuantity,
    cartQuantity: item.cartQuantity,
    stock: p.quantity,
    category: p.category,
    categoryName: p.category?.name || "",
    categoryTranslations: p.category?.translations || null,
    specifications: p.specifications,
    translations: p.translations,
    tags: p.tags,
    avgRating: p.avgRating,
    reviewsCount: p.reviewsCount,
    createdAt: p.createdAt,
  };
};

export const normalizeReview = (r) => ({
  id: r._id,
  rate: r.rate,
  title: r.title,
  text: r.desc,
  date: r.createdAt,
  fullName: r.user?.username || "Anonymous",
  userId: r.user?._id || r.user,
});

export const normalizeTicket = (ticket) => {
  if (!ticket || !ticket.type || ticket.type === "free") {
    return { type: "free", prices: {} };
  }
  const pricing = ticket.pricing || ticket.prices || {};
  const type = ticket.type;
  const prices = {};

  if (type === "static") {
    prices.staticPrice = pricing.staticPrice ?? pricing.static ?? 0;
  } else if (type === "pricePerAge") {
    const p = pricing.pricePerAge || pricing;
    prices.pricePerAge = {
      children: p.children ?? 0,
      adults: p.adults ?? 0,
      seniors: p.seniors ?? 0,
    };
  } else if (type === "pricePerRegion") {
    const p = pricing.pricePerRegion || pricing;
    prices.pricePerRegion = {
      egyptian: p.egyptian ?? 0,
      foreign: p.foreign ?? 0,
    };
  } else if (type === "ageAndRegion") {
    const a = pricing.ageAndRegion || pricing;
    const pair = (g) => ({
      egyptian: g?.egyptian ?? 0,
      foreign: g?.foreign ?? 0,
    });
    prices.ageAndRegion = {
      students: pair(a.students),
      adults: pair(a.adults),
      seniors: pair(a.seniors),
    };
  }

  return { type, prices };
};

export const normalizePlace = (p) => {
  const gov = p.governorate && typeof p.governorate === "object" ? p.governorate : null;
  const governorateId =
    gov?._id || gov?.id || (typeof p.governorate === "string" ? p.governorate : "") || "";
  const governorateName =
    gov?.translations?.EN?.name || gov?.name || p.governorateName || "";
  const locationIframe =
    p.locationIframe || p.location?.iFrame || "";

  return {
    id: p._id,
    _id: p._id,
    name: p.name,
    images: extractImages(p.imgs),
    description: p.desc,
    location: {
      link: p.location,
      iFrame: locationIframe,
    },
    category: p.category,
    categoryName: p.category?.name,
    subCategory: p.subCategory,
    subCategoryName: p.subCategory?.name,
    governorate: gov || governorateId,
    governorateId,
    governorateName,
    translations: p.translations,
    tickets: p.ticket ? normalizeTicket(p.ticket) : null,
    createdAt: p.createdAt,
    // raw passthrough (dashboard form/table compatibility)
    imgs: p.imgs,
    desc: p.desc,
    locationIframe,
  };
};

export const normalizeNight = (n) => {
  const gov = n.governorate && typeof n.governorate === "object" ? n.governorate : null;
  const governorateId =
    gov?._id || gov?.id || (typeof n.governorate === "string" ? n.governorate : "") || "";
  const governorateName =
    gov?.translations?.EN?.name || gov?.name || n.governorateName || "";
  const locationIframe =
    n.locationIframe || n.location?.iFrame || "";

  return {
    id: n._id,
    _id: n._id,
    name: n.name,
    images: extractImages(n.imgs),
    description: n.desc,
    rate: n.avgRating ?? n.rate ?? 0,
    reviewsCount: n.reviewsCount ?? 0,
    location: {
      link: n.location,
      iFrame: locationIframe,
    },
    category: n.category,
    categoryName: n.category?.name,
    subCategory: n.subCategory,
    subCategoryName: n.subCategory?.name,
    governorate: gov || governorateId,
    governorateId,
    governorateName,
    translations: n.translations,
    createdAt: n.createdAt,
    // raw passthrough (dashboard form/table compatibility)
    imgs: n.imgs,
    desc: n.desc,
    locationIframe,
  };
};

export const normalizeEvent = (e) => {
  const gov = e.governorate && typeof e.governorate === "object" ? e.governorate : null;
  const governorateId =
    gov?._id || gov?.id || (typeof e.governorate === "string" ? e.governorate : "") || "";
  const governorateName =
    gov?.translations?.EN?.name || gov?.name || e.governorateName || "";
  const locationIframe =
    e.locationIframe || e.location?.iFrame || "";

  return {
    id: e._id,
    _id: e._id,
    name: e.name,
    images: extractImages(e.imgs),
    description: e.desc,
    startDate: e.startDate,
    endDate: e.endDate,
    status: e.status,
    location: {
      link: e.location,
      iFrame: locationIframe,
    },
    governorate: gov || governorateId,
    governorateId,
    governorateName,
    translations: e.translations,
    createdAt: e.createdAt,
    imgs: e.imgs,
    desc: e.desc,
    locationIframe,
  };
};

export const computeReviewsOverview = (reviews) => {
  const totalReviews = reviews.length;
  if (totalReviews === 0) {
    return { finalRate: 0, totalReviews: 0, rates: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } };
  }
  const finalRate = reviews.reduce((s, r) => s + r.rate, 0) / totalReviews;
  const rates = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  reviews.forEach((r) => {
    const rounded = Math.round(r.rate);
    if (rates[rounded] !== undefined) rates[rounded]++;
  });
  return { finalRate: Math.round(finalRate * 10) / 10, totalReviews, rates };
};

/**
 * Game -> UI shape, localized. The API keeps per-language display text in
 * `translations[LANG]` (title, desc, expectedTime, and per stage — matched by
 * index — question, options (positional), hint.text). Base fields are the
 * fallback for anything a translation leaves out.
 */
export const normalizeGame = (g, locale = "EN") => {
  if (!g) return null;
  const lang = String(locale || "EN").toUpperCase();
  const translations = g.translations && typeof g.translations === "object" ? g.translations : {};
  const tr = translations[lang] || {};
  const trStages = Array.isArray(tr.stages) ? tr.stages : [];

  const placeObj = g.place && typeof g.place === "object" ? g.place : null;
  const placeId = placeObj?._id || placeObj?.id || (typeof g.place === "string" ? g.place : "") || "";
  const placeName =
    placeObj?.translations?.[lang]?.name || placeObj?.name || placeObj?.title || "";
  const placeImgs = placeObj?.imgs ? extractImages(placeObj.imgs) : [];
  const gameImgs = extractImages(g.imgs);

  let rawStages = [];
  if (Array.isArray(g.stages)) {
    for (const item of g.stages) {
      if (!item) continue;
      if (typeof item === "string") {
        try {
          const parsed = JSON.parse(item);
          if (Array.isArray(parsed)) {
            rawStages.push(...parsed.filter(Boolean));
          } else if (parsed && typeof parsed === "object") {
            rawStages.push(parsed);
          }
        } catch {
          // ignore
        }
      } else if (typeof item === "object") {
        rawStages.push(item);
      }
    }
  } else if (typeof g.stages === "string") {
    try {
      const parsed = JSON.parse(g.stages);
      if (Array.isArray(parsed)) rawStages = parsed.filter(Boolean);
    } catch {
      rawStages = [];
    }
  }

  const stages = rawStages
    .filter((s) => s !== null && s !== undefined && typeof s === "object" && !Array.isArray(s))
    .map((s, idx) => {
      const index =
        s.index !== undefined && s.index !== null && s.index !== "" ? Number(s.index) : idx;
      const trStage = trStages.find((ts) => Number(ts?.index) === index) || {};
      const baseOptions = Array.isArray(s.options) ? s.options : [];

      // Every language's option list, positionally aligned with the base one.
      // The API judges answers by position, so any of these strings is valid
      // and an answer in one language maps to the same slot in another.
      const optionSets = [baseOptions];
      Object.values(translations).forEach((t) => {
        const ts = (Array.isArray(t?.stages) ? t.stages : []).find(
          (x) => Number(x?.index) === index,
        );
        if (Array.isArray(ts?.options) && ts.options.length === baseOptions.length) {
          optionSets.push(ts.options);
        }
      });
      const options =
        Array.isArray(trStage.options) && trStage.options.length === baseOptions.length
          ? trStage.options
          : baseOptions;
      const question = trStage.question || s.question || s.title || `Stage ${idx + 1}`;
      // Short public name for the stage (shown before playing instead of the question)
      const label = String(trStage.label || s.label || "").trim();

      return {
        index,
        type: s.type || "choose",
        label,
        question,
        title: question,
        credits: Number(s.credits || 0),
        options,
        baseOptions,
        optionSets,
        correctAnswer: s.correctAnswer || null,
        refrenceImg: s.refrenceImg || null,
        hint: s.hint
          ? {
              text: trStage.hint?.text || s.hint.text || "",
              isFree: s.hint.isFree ?? (!s.hint.cost || Number(s.hint.cost) === 0),
              cost: Number(s.hint.cost || 0),
            }
          : null,
      };
    });

  // Prefer the API's derived total, but fall back to summing the stages when
  // it's missing or 0 (older games were saved with totalCredits: 0).
  const stagesCredits = stages.reduce((acc, st) => acc + (Number(st.credits) || 0), 0);
  const calcTotalCredits = Number(g.totalCredits) > 0 ? Number(g.totalCredits) : stagesCredits;

  const price = Number(g.price || 0);
  const discount = Number(g.discount || 0);
  const priceAfterDiscount = g.priceAfterDiscount !== undefined
    ? Number(g.priceAfterDiscount)
    : Math.max(0, price - (price * (discount / 100)));

  const title = tr.title || g.title || g.name || "Game";
  const desc = tr.desc || g.desc || g.description || "";
  // Pattern values ("3 weeks") are formatted for the active language; legacy
  // free text falls back to the translation, then the base value.
  const rawTime = g.expectedTime || tr.expectedTime || "30m";
  const expectedTime = localizeDuration(rawTime, lang) || tr.expectedTime || rawTime;

  return {
    id: g._id || g.id,
    _id: g._id || g.id,
    locale: lang,
    raw: g,
    translations,
    title,
    name: title,
    description: desc,
    desc,
    price,
    discount,
    sale: discount,
    priceAfterDiscount,
    expectedTime,
    totalCredits: calcTotalCredits,
    totalSteps: stages.length,
    place: placeObj || placeId,
    placeId,
    placeName,
    placeImgs,
    stages,
    steps: stages,
    imgs: gameImgs,
    images: gameImgs.length ? gameImgs : placeImgs,
    image: gameImgs[0] || placeImgs[0] || g.image || "/governorates/cairo.jpg",
    createdAt: g.createdAt,
  };
};

/** Re-localize an already-normalized game (e.g. after the site language changes). */
export const localizeGame = (game, locale) =>
  game?.raw ? normalizeGame(game.raw, locale) : game;

/** Position of an answer string across every language's options (-1 if none). */
export const getOptionPosition = (stage, answer) => {
  if (answer === undefined || answer === null || answer === "") return -1;
  const sets = stage?.optionSets?.length ? stage.optionSets : [stage?.options || []];
  for (const set of sets) {
    const pos = set.map(String).indexOf(String(answer));
    if (pos !== -1) return pos;
  }
  return -1;
};

export const normalizeUserGame = (ug) => {
  if (!ug) return null;
  const finishedStages = Array.isArray(ug.finishedStages) ? ug.finishedStages : [];
  return {
    id: ug._id || ug.id,
    _id: ug._id || ug.id,
    user: ug.user,
    game: ug.game,
    status: ug.status || "in progress",
    earnedCredits: Number(ug.earnedCredits || 0),
    finishedStages: finishedStages.map((fs, idx) => ({
      index: fs.index !== undefined ? fs.index : idx,
      type: fs.type || "choose",
      attempts: Number(fs.attempts || 0),
      status: fs.status || "in progress",
      earnedCredits: Number(fs.earnedCredits || 0),
      hintUsed: Boolean(fs.hintUsed),
      submittedAnswer: fs.submittedAnswer,
    })),
  };
};
