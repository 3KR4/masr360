// Cloudinary helpers.
//
// Vercel's image optimizer is not used (402 once the plan's quota runs out),
// so images are resized by whoever hosts them:
// - cloudinaryLoader: next/image loader (components/ui/AppImage.jsx) — asks
//   Cloudinary for each srcset width, so every screen gets the right size.
// - sizeCloudinaryImage: caps a URL used outside next/image (plain <img>,
//   CSS) at a sane width.

const CLOUDINARY_UPLOAD = /^(https?:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.*)$/;
// a sizing step we added earlier, e.g. "c_limit,w_1600,q_auto/"
const OUR_STEP = /^c_limit,w_\d+,q_[a-z0-9]+\//;

export const isCloudinaryUrl = (url) =>
  typeof url === "string" && CLOUDINARY_UPLOAD.test(url);

const withStep = (url, step) => {
  const match = url.match(CLOUDINARY_UPLOAD);
  if (!match) return url;
  const [, base, rest] = match;
  return `${base}${step}/${rest.replace(OUR_STEP, "")}`;
};

export const sizeCloudinaryImage = (url, width = 1600) => {
  if (!isCloudinaryUrl(url)) return url;
  // already sized by whoever stored the URL
  const first = url.match(CLOUDINARY_UPLOAD)[2].split("/")[0];
  if (/(^|,)w_\d+/.test(first) && !OUR_STEP.test(`${first}/`)) return url;
  return withStep(url, `c_limit,w_${width},q_auto`);
};

export const cloudinaryLoader = ({ src, width, quality }) =>
  withStep(src, `c_limit,w_${width},q_${quality || "auto"}`);
