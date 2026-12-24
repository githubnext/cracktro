import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { LAYOUT, loadLayout, readLayout } from "../build/layout.js";
import { presentationMetadata, serializeJsonLd } from "../build/slides.js";
import { contrast } from "../refresh/brand.mjs";
import { checkNoSymlinkAncestors, starterSocial, validateDeckSources } from "../scaffold.mjs";
import { syncSocialCopy } from "../verify/social-card.mjs";

const paths = {
  trace: "M2 10h4V5h4v4h4",
  bars: "M3 5h5M3 11h10",
  fork: "M8 14V9L3 4M8 9l5-5",
  orbit: "M13 8a5 5 0 1 1-5-5M8 1l3 2-3 2",
};
const read = file => readFileSync(file, "utf8");
const text = value => typeof value === "string" && value.trim() && !/[\x00-\x1f\x7f]/.test(value);

export function applyBranding(root, { title, theme, slides }, choice) {
  const { base, accent, direction } = theme ?? {};
  const { motif, slideId } = choice ?? {};
  if (!text(title) || !text(direction) || !Array.isArray(slides) ||
      !slides.every(item => text(item?.id) && text(item.summary)) ||
      new Set(slides.map(item => item.id)).size !== slides.length) {
    throw new Error("Expected an approved title, theme direction and distinct slide IDs with public summaries.");
  }
  const slide = slides.find(item => item.id === slideId);
  if (!slide || typeof motif !== "string" || !Object.hasOwn(paths, motif) || Object.keys(choice).length !== 2) {
    throw new Error("Expected one approved slideId and a supported motif only.");
  }
  if (![base, accent].every(color => typeof color === "string" && /^#[\da-f]{6}$/i.test(color)) ||
      contrast(base, accent) < 3) throw new Error("Use #RRGGBB base and accent with at least 3:1 contrast.");

  const { deck, slides: source, thumbnailGeneration } = loadLayout(root);
  validateDeckSources(root, deck, source);
  const layout = readLayout(read(join(root, LAYOUT)));
  const index = join(deck, "index.html");
  const icon = join(deck, "favicon.svg");
  const card = join(deck, "og.html");
  for (const file of [icon, card]) checkNoSymlinkAncestors(root, file);
  const html = read(index);
  const { block, data } = presentationMetadata(html);
  const socialTitle = layout["social-title"] || title;
  const description = layout["social-description"] || slide.summary;
  const page = html.replace(block[0], () =>
    block[1] + serializeJsonLd({ ...data, description }) + block[3]);
  const updated = syncSocialCopy(page, socialTitle, description);
  const glyph = `<path d="${paths[motif]}" fill="none" stroke="${accent}" stroke-width="2.5" stroke-linejoin="round"/>`;
  const changes = new Map();
  if (!existsSync(icon) || read(icon) === read(new URL("../starter/favicon.svg", import.meta.url))) {
    changes.set(icon, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16">
  <rect width="16" height="16" rx="3" fill="${base}"/>
  ${glyph}
</svg>
`);
  }
  if (thumbnailGeneration === "on" && !layout["social-image"] && !existsSync(join(deck, "og.png"))) {
    const current = existsSync(card) ? read(card) : undefined;
    if (current === undefined || ["dark", "light"].some(scheme => current === starterSocial(data.name, layout, scheme))) {
      const fg = contrast(base, "#ffffff") > contrast(base, "#000000") ? "#ffffff" : "#000000";
      const template = starterSocial(socialTitle, { "social-description": description });
      changes.set(card, template
        .replace(/^      :root \{ --bg: [^}]+\}/m, `      :root { --bg: ${base}; --fg: ${fg}; --muted: ${fg}; --accent: ${accent}; }`)
        .replace(/<svg [^>]+>[\s\S]*?<\/svg>/, `<svg viewBox="0 0 16 16" aria-hidden="true">${glyph}</svg>`));
    }
  }
  if (updated !== html) changes.set(index, updated);
  for (const [file, content] of changes) writeFileSync(file, content);
  return [...changes.keys()];
}

if (import.meta.main) {
  const [input, choice] = process.argv.slice(2);
  if (!input || !choice) throw new Error("Usage from host root: node rig/apply-branding.mjs input.json choice.json");
  const files = applyBranding(process.cwd(), JSON.parse(read(input)), JSON.parse(read(choice)));
  console.log(JSON.stringify({ updated: files }));
}
