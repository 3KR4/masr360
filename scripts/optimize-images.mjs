// One-off / repeatable: shrink the local images the site actually uses.
//
// Images are served as-is (no Vercel optimizer, see next.config.mjs), so a
// 10 MB JPEG in /public reaches the browser at 10 MB. This script:
//   1. finds every "/path/to/file.(png|jpg|jpeg)" written in the source,
//   2. writes a resized WebP next to it (max 2000px wide, alpha kept),
//   3. points those source references at the .webp.
// Originals stay in /public (other systems may still link to them).
//
//   node scripts/optimize-images.mjs          -> convert + rewrite
//   node scripts/optimize-images.mjs --dry    -> report only

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC = path.join(ROOT, "public");
const SRC_DIRS = ["app", "components", "data", "constants", "utlies", "utils", "lang", "Contexts", "hooks", "styles"];
const SRC_FILES = ["data.js"];
const MIN_BYTES = 60 * 1024; // smaller files aren't worth it
const MAX_WIDTH = 2000;
const DRY = process.argv.includes("--dry");

const REF = /(["'(])(\/[A-Za-z0-9_./ %-]+?\.(?:png|jpe?g))(["')])/gi;

const walk = (dir) =>
  fs.existsSync(dir)
    ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) return e.name === "node_modules" ? [] : walk(p);
        return /\.(jsx?|mjs|css)$/.test(e.name) ? [p] : [];
      })
    : [];

const files = [...SRC_DIRS.flatMap((d) => walk(path.join(ROOT, d))), ...SRC_FILES.map((f) => path.join(ROOT, f))].filter(
  (f) => fs.existsSync(f),
);

// 1. collect references
const refs = new Set();
for (const f of files) {
  for (const m of fs.readFileSync(f, "utf8").matchAll(REF)) refs.add(m[2]);
}

// 2. convert
const converted = new Map(); // "/a.png" -> "/a.webp"
let before = 0;
let after = 0;
for (const ref of [...refs].sort()) {
  const abs = path.join(PUBLIC, decodeURI(ref));
  if (!fs.existsSync(abs)) continue;
  const size = fs.statSync(abs).size;
  if (size < MIN_BYTES) continue;

  const outRef = ref.replace(/\.(png|jpe?g)$/i, ".webp");
  const outAbs = path.join(PUBLIC, decodeURI(outRef));

  const img = sharp(abs, { failOn: "none" }).rotate();
  const meta = await img.metadata();
  const buf = await img
    .resize({ width: Math.min(meta.width || MAX_WIDTH, MAX_WIDTH), withoutEnlargement: true })
    .webp({ quality: 78, alphaQuality: 90, effort: 5 })
    .toBuffer();

  if (buf.length > size * 0.85) continue; // not worth switching
  before += size;
  after += buf.length;
  converted.set(ref, outRef);
  console.log(`${(size / 1024).toFixed(0).padStart(6)}K -> ${(buf.length / 1024).toFixed(0).padStart(5)}K  ${ref}`);
  if (!DRY) fs.writeFileSync(outAbs, buf);
}

// 3. rewrite references
let touched = 0;
if (!DRY && converted.size) {
  for (const f of files) {
    const src = fs.readFileSync(f, "utf8");
    const next = src.replace(REF, (all, a, ref, b) => (converted.has(ref) ? `${a}${converted.get(ref)}${b}` : all));
    if (next !== src) {
      fs.writeFileSync(f, next);
      touched += 1;
    }
  }
}

console.log(
  `\n${converted.size} images: ${(before / 1048576).toFixed(1)} MB -> ${(after / 1048576).toFixed(1)} MB` +
    (DRY ? " (dry run)" : `, ${touched} source files updated`),
);
