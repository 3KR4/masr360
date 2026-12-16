"use client";
import NextImage from "next/image";
import { cloudinaryLoader, isCloudinaryUrl } from "@/utils/cloudinary";

/**
 * Drop-in replacement for next/image — use this everywhere instead.
 *
 * Vercel's optimizer isn't used (it answers 402 once the plan's quota is
 * used), so:
 * - Cloudinary images get a real srcset, resized by Cloudinary per width;
 *   pass `sizes` for anything that isn't full-width.
 * - Everything else (local /public files, other hosts) is served as-is —
 *   local photos are pre-shrunk by scripts/optimize-images.mjs.
 */
export default function AppImage({ src, unoptimized, ...props }) {
  if (!unoptimized && isCloudinaryUrl(src)) {
    return <NextImage src={src} loader={cloudinaryLoader} {...props} />;
  }
  return <NextImage src={src} unoptimized {...props} />;
}
