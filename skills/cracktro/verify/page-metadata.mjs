#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { findLayoutRoot, layoutSource, loadLayout } from "../build/layout.js";
import { isMain } from "../is-main.mjs";
import { validatePreviewUrl } from "../scaffold.mjs";

const decode = value => value.replace(/&(#x[\da-f]+|#\d+|amp|quot|apos|lt|gt);/gi, (entity, name) => {
  const named = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">" };
  if (name[0] !== "#") return named[name.toLowerCase()];
  const code = name[1].toLowerCase() === "x" ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
  return code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff) ? String.fromCodePoint(code) : "\ufffd";
});

// Inspect only static head markup; comments and raw-text elements cannot provide tags.
function readHead(html) {
  const tokens = /<!--[\s\S]*?-->|<(script|style|title|template|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>|<\/?[a-z][\w:-]*(?:"[^"]*"|'[^']*'|[^'">])*>/gi;
  const meta = [], links = [], titles = [], scripts = [];
  let inHead = false, closed = false;
  for (const match of html.matchAll(tokens)) {
    const tag = match[0];
    if (/^<head(?:\s|>)/i.test(tag)) { inHead = true; continue; }
    if (!inHead || /^<!--/.test(tag)) continue;
    if (/^<\/head\s*>/i.test(tag)) { closed = true; break; }
    if (/^<body\b/i.test(tag)) break;
    const attrs = Object.create(null);
    const opening = tag.match(/^<[\w:-]+\b(?:"[^"]*"|'[^']*'|[^'">])*>/)?.[0] || "";
    for (const [, name, double, single, bare] of opening.matchAll(/\s+([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) {
      attrs[name.toLowerCase()] ??= decode(double ?? single ?? bare);
    }
    if (/^<meta\b/i.test(tag)) meta.push(attrs);
    else if (/^<link\b/i.test(tag)) links.push(attrs);
    else if (/^<title\b/i.test(tag)) titles.push(decode(tag.slice(opening.length).replace(/<\/title\s*>$/i, "")));
    else if (/^<script\b/i.test(tag) && attrs.type?.toLowerCase() === "application/ld+json") scripts.push(tag.slice(opening.length).replace(/<\/script\s*>$/i, ""));
  }
  if (!closed) throw new Error("Expected an explicit <head>...</head>.");
  return { meta, links, titles, scripts };
}

export function lintPageMetadata(html, layout) {
  const issues = [];
  const { meta, links, titles, scripts } = readHead(html);
  const url = layout.url;
  if (!url) throw new Error("Set the published url in the layout before checking page metadata.");
  validatePreviewUrl(url, "url");
  if (layout["social-image"]) validatePreviewUrl(layout["social-image"], "social-image");
  const one = (label, values, expected) => {
    if (values.length !== 1 || typeof values[0] !== "string" || !values[0].trim()) {
      issues.push(`${label}: expected exactly one non-empty value`);
      return;
    }
    if (expected !== undefined && values[0] !== expected) issues.push(`${label}: does not match ${JSON.stringify(expected)}`);
    return values[0];
  };
  const tag = (key, expected) => one(key, meta.filter(m => (m[key.startsWith("og:") ? "property" : "name"] || "").toLowerCase() === key).map(m => m.content), expected);
  one("title", titles);
  const description = tag("description", layout["social-description"] || undefined);
  const title = tag("og:title", layout["social-title"] || undefined);
  tag("twitter:title", title);
  tag("og:description", description);
  tag("twitter:description", description);
  one("canonical", links.filter(link => (link.rel || "").toLowerCase().split(/\s+/).includes("canonical")).map(link => link.href), url);
  tag("og:url", url);
  tag("twitter:url", url);
  try {
    const blocks = scripts.map(script => JSON.parse(script)).filter(data => data?.["@type"] === "PresentationDigitalDocument");
    if (blocks.length !== 1) issues.push(`talk page must have exactly one PresentationDigitalDocument JSON-LD block, found ${blocks.length}`);
    else if (blocks[0].url !== url) issues.push(`PresentationDigitalDocument JSON-LD url: does not match ${JSON.stringify(url)}`);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    issues.push(`talk page JSON-LD is not valid JSON: ${error.message}`);
  }
  const imageTags = meta.filter(m => /^(?:og|twitter):image(?::[\w-]+)?$/i.test(m.property || m.name || ""));
  const hasImage = imageTags.length > 0 || !!layout["social-image"] || layout.thumbnailGeneration !== "off";
  tag("twitter:card", hasImage ? "summary_large_image" : "summary");
  if (hasImage) {
    const base = new URL(url);
    base.search = "";
    if (!base.pathname.endsWith("/") && !base.pathname.endsWith("/index.html")) base.pathname += "/";
    const image = layout["social-image"] || new URL("og.png", new URL(".", base)).href;
    tag("og:image", image);
    tag("twitter:image", image);
    const alt = layout["social-image-alt"]?.trim();
    if (!alt) issues.push("layout social-image-alt: expected a non-empty image description");
    const imageAlt = tag("og:image:alt", alt || undefined);
    tag("twitter:image:alt", alt || imageAlt);
    for (const key of ["og:image:url", "og:image:secure_url", "twitter:image:src"]) {
      for (const item of meta.filter(m => (m.property || m.name || "").toLowerCase() === key)) {
        if (item.content !== image) issues.push(`${key}: does not match ${JSON.stringify(image)}`);
      }
    }
  }
  return issues;
}

if (isMain(import.meta.url)) {
  try {
    const { values } = parseArgs({ options: { root: { type: "string" }, help: { type: "boolean" } } });
    if (values.help) console.log("Usage: node <skill-dir>/verify/page-metadata.mjs [--root DIR]\nRead-only lint of published source page metadata against its layout.");
    else {
      const root = resolve(values.root ?? (findLayoutRoot(process.cwd()) || process.cwd()));
      const { deck } = loadLayout(root);
      const file = join(deck, "index.html");
      const issues = lintPageMetadata(readFileSync(file, "utf8"), layoutSource(root));
      for (const issue of issues) console.error(`${file}: ${issue}`);
      if (issues.length) process.exitCode = 1;
      else console.log(`cracktro: page metadata matches layout: ${file}`);
    }
  } catch (error) {
    console.error(`cracktro page metadata: ${error.message}`);
    process.exitCode = 1;
  }
}
