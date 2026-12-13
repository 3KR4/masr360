// Images are served straight from their URLs (next.config.mjs:
// images.unoptimized) — Vercel's optimizer answers 402 once the plan's quota
// is used. To keep pages light anyway, Cloudinary images are asked for a
// capped size: max 1600px wide (never upscaled), automatic quality, and the
// URL's own f_auto keeps the best format per browser.

const CLOUDINARY_UPLOAD = /^(https?:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.*)$/;

export const sizeCloudinaryImage = (url, width = 1600) => {
  if (typeof url !== "string") return url;
  const match = url.match(CLOUDINARY_UPLOAD);
  if (!match) return url;
  const [, base, rest] = match;
  // Already sized (by us or by whoever stored the URL)
  if (/(^|[,/])w_\d+/.test(rest.split("/")[0])) return url;
  return `${base}c_limit,w_${width},q_auto/${rest}`;
};
