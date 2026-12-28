import { readFileSync, writeFileSync } from "node:fs";
import { serializeJsonLd } from "../build/slides.js";
import { isMain } from "../is-main.mjs";
import catalog from "./catalog.json" with { type: "json" };
import registry from "./registry.js";

const read = name => readFileSync(new URL(name, import.meta.url), "utf8");
const template = registryFactory();
function registryFactory() {
  const source = read("registry.js");
  return source.slice(source.indexOf("function create("));
}

// Use literal ids anywhere in reviewed source, including emitted diagram tuples.
// Dynamic lookups declare their namespace with a `cracktro-icons: ci` comment.
export function iconBundle(source) {
  const selected = new Set();
  function add(item) {
    if (selected.has(item.id)) return;
    selected.add(item.id);
    if (item.fallback) add(registry.describe(item.fallback));
  }
  for (const [, pack] of source.matchAll(/\bcracktro-icons:\s*([\w.-]+)/g)) {
    const items = registry.list(pack === "all" ? undefined : pack);
    if (!items.length) throw new Error(`Unknown icon pack "${pack}": try ci, infra or all`);
    items.forEach(add);
  }
  for (const [, method, query] of source.matchAll(/\bicons\.(list|search)\(\s*["'`]([^"'`]+)["'`]\s*\)/g))
    registry[method](query).forEach(add);
  for (const [, , name] of source.matchAll(/(["'`])([a-z][\w-]*(?:\.[a-z][\w-]*)+)\1/g)) {
    const item = registry.resolve(name);
    if (item) add(item);
  }
  if (!selected.size && !/\b(?:CracktroDeck\.icons|icons\.(?:list|search|resolve|describe|svg|draw)\s*\()/.test(source)) return "";
  const icons = catalog.icons.filter(item => selected.has(item.id));
  const assets = {}, sources = {};
  for (const { asset } of icons) {
    assets[asset] = catalog.assets[asset];
    const collection = asset.split(":")[0];
    sources[collection] = catalog.sources[collection];
  }
  return `window.CracktroIconRegistry = (legacy, grids) => (${template})(${serializeJsonLd({ icons, assets, sources })}, legacy, grids);\n`;
}

if (isMain(import.meta.url)) {
  const [, , output, ...ids] = process.argv;
  for (const id of ids) registry.describe(id);
  writeFileSync(output, iconBundle(ids.length ? JSON.stringify(ids) : "cracktro-icons: all"));
}
