// Offline checks only. Header dimensions are not a substitute for a browser decode or visual review.
import { createHash } from "node:crypto";
import { lstatSync, readFileSync } from "node:fs";
import { join } from "node:path";

const MiB = 1024 * 1024;
const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const fields = new Set(["id", "path", "sha256", "source", "origin", "rights", "generator", "model", "brief",
  "references", "requested", "width", "height", "transformations", "safety", "quality", "slides", "alt"]);
const png = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex");

function jpegSize(b) {
  // Skip length-prefixed metadata until a start-of-frame marker, never scan compressed data.
  for (let i = 2; i < b.length && b[i] === 0xff;) {
    while (b[i] === 0xff) i++;
    const marker = b[i++];
    if (marker === 0xda || marker === 0xd9 || i + 2 > b.length) break;
    const length = b.readUInt16BE(i);
    if (length < 2 || i + length > b.length) break;
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      if (length < 8) break;
      return { format: "jpeg", width: b.readUInt16BE(i + 5), height: b.readUInt16BE(i + 3) };
    }
    i += length;
  }
}

function webpSize(b) {
  const size = b.readUInt32LE(16);
  if (b.readUInt32LE(4) + 8 !== b.length || size + 20 > b.length) return;
  switch (b.toString("latin1", 12, 16)) {
    case "VP8 ":
      if (size >= 10 && b.readUIntLE(23, 3) === 0x2a019d)
        return { format: "webp", width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
      break;
    case "VP8L":
      if (size >= 5 && b[20] === 0x2f) {
        const packed = b.readUInt32LE(21);
        return { format: "webp", width: 1 + (packed & 0x3fff), height: 1 + ((packed >>> 14) & 0x3fff) };
      }
      break;
    case "VP8X":
      if (size === 10 && !(b[20] & 2))
        return { format: "webp", width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
  }
}

export function imageInfo(bytes) {
  const b = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes);
  let info;
  if (b.length >= 24 && b.subarray(0, 16).equals(png))
    info = { format: "png", width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  else if (b[0] === 0xff && b[1] === 0xd8) info = jpegSize(b);
  else if (b.length >= 20 && b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP")
    info = webpSize(b);
  if (!info?.width || !info.height) throw new Error("expected a valid PNG, JPEG or WebP header");
  return info;
}

export function imageSize(bytes) {
  const { width, height } = imageInfo(bytes);
  return { width, height };
}

const sensitive = /[\x00-\x1f\x7f]|\b(?:github_pat_|gh[pousr]_|sk-)[\w-]{12,}|\b(?:password|secret|token|api[_-]?key|sig|signature)\s*[:=]|https?:\/\/[^/\s]+@|[\w.+-]+@[\w.-]+\.\w|\b(?:private|confidential|internal.only)\s*:|\b(?:file|data|javascript):\/\//i;
export const safeImageText = value => typeof value === "string" && !!value.trim() && !sensitive.test(value);
const positive = n => Number.isSafeInteger(n) && n > 0;

export function checkImageRecord(asset) {
  if (!safeImageText(asset?.id) || !idPattern.test(asset.id)) throw new Error("expected a stable lowercase image id");
  if (Object.keys(asset).some(key => !fields.has(key))) throw new Error("unsupported image metadata");
  if (!safeImageText(asset.path) || !/^(?:[\w-][\w.-]*\/)*[\w-][\w.-]*\.(?:png|jpe?g|webp)$/i.test(asset.path))
    throw new Error("expected a local deck-relative image path");
  if (!["generated", "ai-edited", "authentic"].includes(asset.source)) throw new Error("invalid source");
  for (const key of ["origin", "rights", "alt"])
    if (!safeImageText(asset[key])) throw new Error(`missing or unsafe ${key}`);
  if (/^(?:unknown|unclear|none|unlicensed|pending|tbd|todo|n\/a|denied|not (?:permitted|cleared|approved))\b/i.test(asset.rights.trim()))
    throw new Error("rights must permit publication");
  for (const key of ["references", "transformations", "slides"])
    if (!Array.isArray(asset[key]) || !asset[key].every(safeImageText)) throw new Error(`invalid ${key}`);
  if (!asset.slides.length || !asset.slides.every(id => idPattern.test(id)))
    throw new Error("slides must list consuming slide ids");
  const ai = asset.source !== "authentic";
  for (const key of ["generator", "model", "brief"])
    if ((ai || asset[key] != null) && !safeImageText(asset[key])) throw new Error(`missing or unsafe ${key}`);
  if (ai || asset.requested != null) {
    if (!positive(asset.requested?.width) || !positive(asset.requested?.height) || Object.keys(asset.requested).length !== 2)
      throw new Error("expected requested dimensions");
  }
  if (asset.source === "ai-edited" && !asset.references.length) throw new Error("AI edits require references");
  if (asset.source === "ai-edited" && !asset.transformations.length) throw new Error("AI edits require transformations");
  for (const key of ["safety", "quality"])
    if (asset[key] !== "approved") throw new Error(`${key} review not approved`);
}

export function checkImages(deckDir) {
  const file = join(deckDir, "images.json");
  const stat = lstatSync(file, { throwIfNoEntry: false });
  if (!stat) return null;
  if (!stat.isFile()) throw new Error("images.json must be a regular file");
  let manifest;
  try {
    manifest = JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    throw new Error("Cannot read images.json", { cause: error });
  }
  return checkImageManifest(deckDir, manifest);
}

export function checkImageManifest(deckDir, manifest) {
  if (!Array.isArray(manifest?.assets) || Object.keys(manifest).length !== 1)
    throw new Error("images.json: expected only an assets array");
  const ids = new Set(), paths = new Set(), hashes = new Set();
  let total = 0;
  for (const [i, asset] of manifest.assets.entries()) {
    try {
      checkImageRecord(asset);
      if (ids.has(asset.id)) throw new Error("duplicate id");
      if (paths.has(asset.path.toLowerCase())) throw new Error("duplicate path");
      if (hashes.has(asset.sha256)) throw new Error("duplicate content: reuse the original image id");
      hashes.add(asset.sha256);
      ids.add(asset.id);
      paths.add(asset.path.toLowerCase());
      let path = deckDir, entry;
      for (const part of asset.path.split("/")) {
        path = join(path, part);
        entry = lstatSync(path);
        if (entry.isSymbolicLink()) throw new Error("image paths cannot contain symlinks");
      }
      if (!entry.isFile()) throw new Error("expected regular image file");
      total += entry.size;
      if (entry.size > 4 * MiB || total > 24 * MiB) throw new Error("image byte budget exceeded");
      const bytes = readFileSync(path);
      if (createHash("sha256").update(bytes).digest("hex") !== asset.sha256) throw new Error("sha256 mismatch");
      const { width, height, format } = imageInfo(bytes);
      if (asset.path.split(".").pop().toLowerCase().replace(/^jpg$/, "jpeg") !== format)
        throw new Error("image format does not match extension");
      if (width !== asset.width || height !== asset.height) throw new Error("image dimensions mismatch");
      if (Math.max(width, height) > 4096) throw new Error("image dimensions exceed 4096 px");
    } catch (error) {
      throw new Error(`images.json assets[${i}]: ${error.message}`, { cause: error });
    }
  }
  return manifest;
}

export function renderImages(manifest) {
  const assets = (manifest?.assets ?? []).map(({ id, path, source, width, height, alt }) =>
    ({ id, path, source, width, height, alt }));
  return `window.CracktroImages = ${JSON.stringify({ assets }).replaceAll("<", "\\u003c")};\n`;
}
