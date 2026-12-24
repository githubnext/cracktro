#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { imageInfo } from "../build/images.js";
import { findLayoutRoot, LAYOUT, loadLayout, readLayout } from "../build/layout.js";
import { isMain } from "../is-main.mjs";
import { loaderThumbnailState, socialCardTags, socialCopyTags, syncLoaderThumbnail, validateDeckSources, validatePreviewUrl } from "../scaffold.mjs";
import { renderSocial } from "./social.mjs";

const HELP = `Usage: node <skill-dir>/verify/social-card.mjs [--root DIR] [--write | --live]

Check favicon links and static Open Graph and Twitter image tags against .github/cracktro.md
(url, social-image-alt and optional social-image). Without a published URL,
prepare the local loader only. Default: read-only local check.
  --write  Render a missing og.png from og.html with Playwright and sync index.html.
           Never overwrite an image or replace a configured custom URL.
           Link an existing favicon.svg from index.html and og.html if missing.
           thumbnailGeneration: off disables rendering, not reuse of existing covers.
  --live   Fetch the published HTML and image anonymously, including external images.
  --root   Repository root (default: nearest layout above cwd)
`;

// Read source tags, not the post-JavaScript DOM. Keep offsets for surgical edits.
function cardHead(html, keys = /^(?:twitter:card|(?:og|twitter):image(?::[\w-]+)?)$/) {
  const tokens = /<!--[\s\S]*?-->|<(script|style|title|template|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>|<\/?[a-z][\w:-]*(?:"[^"]*"|'[^']*'|[^'">])*>/gi;
  const tags = [];
  let start, icon;
  for (const match of html.matchAll(tokens)) {
    const [tag] = match;
    if (/^<head(?:\s|>)/i.test(tag)) start = match.index + tag.length;
    if (/^<body\b/i.test(tag)) break;
    if (start === undefined) continue;
    if (/^<\/head\s*>/i.test(tag)) return { start, tags, icon };
    if (!/^<(meta|link)\s/i.test(tag)) continue;
    if (/^<meta\s+charset\s*=/i.test(tag)) start = match.index + tag.length;
    const attrs = Object.create(null);
    for (const [, name, double, single, bare] of tag.matchAll(/\s+([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) {
      attrs[name.toLowerCase()] = double ?? single ?? bare;
    }
    if (/^<link\s/i.test(tag)) {
      if (/(?:^|\s)icon(?:\s|$)/i.test(attrs.rel)) icon ||= attrs.href?.trim();
      continue;
    }
    const key = (attrs.property ?? attrs.name ?? "").toLowerCase();
    if (!keys.test(key)) continue;
    const content = attrs.content?.replaceAll("&quot;", '"').replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&");
    tags.push({ key, content, property: !!attrs.property, index: match.index, length: tag.length });
  }
  throw new Error("Expected an explicit <head>...</head>.");
}

export function syncSocialCopy(html, title, description) {
  const copy = socialCopyTags(title, description);
  return syncCard(html, cardHead(html, /^(?:description|(?:og|twitter):(?:title|description))$/), copy);
}

function withFavicon(html, deck, write) {
  const { start, icon } = cardHead(html);
  if (icon && !/^(?:\.\/)?favicon\.svg(?:[?#]|$)/i.test(icon)) return html;
  const file = join(deck, "favicon.svg");
  if (!existsSync(file) || !/<svg\b/i.test(readFileSync(file, "utf8"))) {
    throw new Error(`Supply a themed SVG favicon at ${file}.`);
  }
  if (icon) return html;
  if (!write) throw new Error("Missing favicon link. Run social-card.mjs --write.");
  const eol = html.includes("\r\n") ? "\r\n" : "\n";
  return html.slice(0, start) + `${eol}    <link rel="icon" href="./favicon.svg" type="image/svg+xml">` + html.slice(start);
}

function syncCard(html, { start, tags }, expected) {
  const eol = html.includes("\r\n") ? "\r\n" : "\n";
  const indent = tags.length ? html.slice(0, tags[0].index).match(/[ \t]*$/)[0] : "    ";
  const block = expected.map(tag => tag.html).join(eol + indent);
  if (!tags.length) return html.slice(0, start) + eol + indent + block + html.slice(start);
  for (const tag of tags.toReversed()) {
    const before = html.slice(0, tag.index);
    const after = html.slice(tag.index + tag.length);
    html = tag === tags[0] ? before + block + after : before.replace(/\r?\n[ \t]*$/, "") + after;
  }
  return html;
}

function cardMismatch({ tags }, expected, requireDimensions = false) {
  for (const { key, value } of expected) {
    const matches = tags.filter(tag => tag.key === key);
    if (!requireDimensions && !matches.length && /^og:image:(width|height|type)$/.test(key)) continue;
    if (matches.length !== 1 || matches[0].property !== key.startsWith("og:") || matches[0].content !== value) return key;
  }
  const image = expected.find(tag => tag.key === "og:image").value;
  return tags.find(tag => /^(og:image:(url|secure_url)|twitter:image:src)$/.test(tag.key) && tag.content !== image)?.key;
}

function checkCard(head, expected) {
  const key = cardMismatch(head, expected);
  if (key) throw new Error(`Expected one matching ${key} in the static <head>. Run social-card.mjs --write before publishing.`);
}

async function download(url, type) {
  const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  const mime = response.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (!type.includes(mime)) throw new Error(`${url}: expected ${type.join(" or ")}, got ${mime || "no Content-Type"}`);
  const chunks = [];
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.length;
    if (size > 5 * 1024 * 1024) throw new Error(`${url}: larger than 5 MiB`);
    chunks.push(chunk);
  }
  return { bytes: Buffer.concat(chunks), mime };
}

function checkImage(bytes, mime) {
  const info = imageInfo(bytes);
  if (!["png", "jpeg"].includes(info.format) || (mime && mime !== `image/${info.format}`)) {
    throw new Error("Expected a PNG or JPEG matching its Content-Type.");
  }
  if (info.width < 600 || info.height < 315 || info.width <= info.height || bytes.length > 5 * 1024 * 1024) {
    throw new Error("Use a landscape social image of at least 600x315, up to 5 MiB (recommended: 1200x630).");
  }
  const end = info.format === "png" ? Buffer.from("0000000049454e44ae426082", "hex") : Buffer.from([0xff, 0xd9]);
  if (!bytes.includes(end)) {
    throw new Error("Truncated social image.");
  }
  return info;
}

async function localImage(root, deck, path, render, log) {
  if (!/^(?:[\w-][\w. -]*\/)*[\w-][\w. -]*$/.test(path)) throw new Error("Invalid deck-relative social image path.");
  const file = join(deck, path);
  if (render && path === "og.png" && !existsSync(file)) {
    const template = join(deck, "og.html");
    if (!existsSync(template)) throw new Error(`Missing ${template}. Create the template or supply a custom social-image.`);
    await renderSocial({ url: pathToFileURL(template).href, outFile: file, log, root });
  }
  if (!existsSync(file)) throw new Error(`Missing social image: ${file}. Supply the image before publishing.`);
  return checkImage(readFileSync(file), /\.png$/i.test(path) ? "image/png" : /\.jpe?g$/i.test(path) ? "image/jpeg" : undefined);
}

export async function socialCard({ root, write, live, log = console.log }) {
  if (write && live) throw new Error("Use --write before deploying, then --live separately.");
  const { deck, slides, url, thumbnailGeneration } = loadLayout(root);
  const layout = readLayout(readFileSync(join(root, LAYOUT), "utf8"));
  const custom = layout["social-image"];
  const noCover = thumbnailGeneration === "off" && !custom && !existsSync(join(deck, "og.png"));
  const alt = layout["social-image-alt"]?.trim();
  if (!url && (live || custom)) throw new Error(`Set the published url in ${LAYOUT}.`);
  validatePreviewUrl(url, "url");
  validatePreviewUrl(custom, "social-image");
  const index = join(deck, "index.html");
  if (!live) validateDeckSources(root, deck, slides);
  const original = live ? (await download(url, ["text/html"])).bytes.toString("utf8") : readFileSync(index, "utf8");
  const html = live ? original : withFavicon(original, deck, write);
  const template = join(deck, "og.html");
  const source = !live && existsSync(template) ? readFileSync(template, "utf8") : undefined;
  const preview = source === undefined ? undefined : withFavicon(source, deck, write);
  const syncPage = (page, thumbnail) => {
    if (live) return;
    const loaderState = loaderThumbnailState(page);
    const updated = syncLoaderThumbnail(page, thumbnail);
    if (!write && updated !== page) throw new Error("Loading screen is out of sync. Run social-card.mjs --write.");
    if (write) {
      if (updated !== original) writeFileSync(index, updated);
      if (preview !== source) writeFileSync(template, preview);
    }
    if (loaderState === "custom") {
      log("Custom loading screen skipped: no supported thumbnail slot; its thumbnail was not checked or updated.");
    } else if (loaderState === "stock") {
      const action = write && updated !== page ? "synchronized" : "checked";
      log(thumbnail
        ? `Stock loader thumbnail ${action}: ${thumbnail}.`
        : "Stock loader checked: no local thumbnail configured.");
    } else if (loaderState === "supported" && thumbnail) {
      const action = write && updated !== page ? "synchronized" : "verified";
      log(`Supported loader thumbnail ${action}: ${thumbnail}.`);
    }
  };
  const head = cardHead(html);
  if (live && !head.icon) throw new Error("Missing favicon link on the published page.");
  const advertisesImage = head.tags.some(tag => tag.key !== "twitter:card" || tag.content === "summary_large_image");
  if (noCover && (!url || !advertisesImage)) {
    syncPage(html);
    log("Social card skipped: thumbnailGeneration: off and no existing cover.");
    return;
  }
  if (!url) {
    await localImage(root, deck, "og.png", write && thumbnailGeneration === "on", log);
    syncPage(html, "./og.png");
    log("Local thumbnail: og.png. No published url; public metadata and live checks deferred.");
    return;
  }
  const base = new URL(url);
  base.search = "";
  if (!base.pathname.endsWith("/") && !base.pathname.endsWith("/index.html")) base.pathname += "/";
  const folder = new URL(".", base).href;
  const image = custom || new URL("og.png", folder).href;
  if (write && !custom) {
    const existing = head.tags.find(tag => /^(og|twitter):image(:(url|secure_url|src))?$/.test(tag.key) && tag.content && tag.content !== image);
    if (existing) throw new Error(`Existing custom ${existing.key}: set social-image in ${LAYOUT} before syncing.`);
    if (noCover) {
      syncPage(syncCard(html, head, socialCardTags()));
      log("Removed references to missing og.png: thumbnailGeneration: off.");
      return;
    }
  }
  if (!alt) throw new Error(`Set descriptive social-image-alt in ${LAYOUT}.`);
  let info, thumbnail;
  if (live) {
    checkCard(head, socialCardTags(image, alt));
    const { bytes, mime } = await download(image, ["image/png", "image/jpeg"]);
    info = checkImage(bytes, mime);
  } else {
    const target = new URL(image);
    target.search = "";
    if (target.href.startsWith(folder)) {
      const path = decodeURIComponent(target.href.slice(folder.length));
      info = await localImage(root, deck, path, write && thumbnailGeneration === "on", log);
      thumbnail = `./${new URL(image).href.slice(folder.length)}`;
    }
  }
  const expected = socialCardTags(image, alt, info);
  const synced = write && cardMismatch(head, expected, true) ? syncCard(html, head, expected) : html;
  checkCard(synced === html ? head : cardHead(synced), expected);
  syncPage(synced, thumbnail);
  log(`${live ? "Published" : "Local"} social card: ${image} (${info ? `${info.width}x${info.height} ${info.format}` : "external image not checked; use --live"})`);
}

if (isMain(import.meta.url)) {
  try {
    const { values } = parseArgs({ options: {
      root: { type: "string" }, write: { type: "boolean" }, live: { type: "boolean" }, help: { type: "boolean" },
    } });
    if (values.help) console.log(HELP);
    else await socialCard({ ...values, root: resolve(values.root ?? (findLayoutRoot(process.cwd()) || process.cwd())) });
  } catch (error) {
    console.error(`cracktro social card: ${error.message}`);
    process.exitCode = 1;
  }
}
