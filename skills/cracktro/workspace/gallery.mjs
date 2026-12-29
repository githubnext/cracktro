import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { presentationMetadata } from "../build/slides.js";
import { publicPath } from "./discover.mjs";

const escape = text => String(text).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const VISIBLE_TAG_LIMIT = 12;
const GITHUB_ICON = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82A7.65 7.65 0 0 1 8 4.1c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg>`;

const parseTags = layout => {
  const seen = new Set();
  const tags = [];
  for (const source of [layout.tags, layout.labels]) {
    if (!source) continue;
    const values = Array.isArray(source) ? source : String(source).split(",");
    for (const raw of values) {
      const label = String(raw).trim();
      if (!label) continue;
      const key = label.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      tags.push({ key, label });
    }
  }
  return tags;
};

function parseHttpUrl(raw, field) {
  if (typeof raw !== "string" || !raw.trim()) throw new Error(`Invalid gallery ${field}: expected an http(s) URL`);
  let parsed;
  try { parsed = new URL(raw); } catch { throw new Error(`Invalid gallery ${field}: ${raw}`); }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error(`Invalid gallery ${field}: only http(s) URLs are allowed`);
  }
  return parsed;
}

function parseRepo(raw) {
  if (raw === undefined || raw === null || raw === "") return null;
  if (typeof raw !== "string") throw new Error(`Invalid gallery external repo: ${raw}`);
  const trimmed = raw.trim();
  if (/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(trimmed)) {
    return { label: trimmed, href: `https://github.com/${trimmed}` };
  }
  const parsed = parseHttpUrl(trimmed, "external repo");
  const label = parsed.pathname.replace(/^\/|\/$/g, "") || parsed.host;
  return { label, href: parsed.href };
}

function parseExternalThumbnail(site, raw, title) {
  if (raw === undefined || raw === null || raw === "") return null;
  if (typeof raw !== "string") throw new Error(`External presentation ${title}: invalid thumbnail`);
  const trimmed = raw.trim();
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) {
    return { src: parseHttpUrl(trimmed, "external thumbnail").href, external: true };
  }
  const rel = publicPath(trimmed);
  if (!existsSync(join(site, "shared", rel))) {
    throw new Error(`External presentation ${title}: missing shared thumbnail ${trimmed}`);
  }
  return { src: `./shared/${rel}`, external: false };
}

function parseExternalEntries(site, external) {
  if (external === undefined) return [];
  if (!Array.isArray(external)) throw new Error("gallery.external must be an array");
  return external.map((entry, index) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      throw new Error(`gallery.external[${index}] must be an object`);
    }
    const title = typeof entry.title === "string" ? entry.title.trim() : "";
    if (!title) throw new Error(`gallery.external[${index}] requires a non-empty title`);
    const url = parseHttpUrl(entry.url, `external[${index}].url`);
    if (entry.description !== undefined && typeof entry.description !== "string") {
      throw new Error(`gallery.external[${index}].description must be a string`);
    }
    if (entry.category !== undefined && typeof entry.category !== "string") {
      throw new Error(`gallery.external[${index}].category must be a string`);
    }
    return {
      title,
      url: url.href,
      host: url.host,
      description: (entry.description || "").trim(),
      category: (entry.category || "").trim() || "Talk",
      repo: parseRepo(entry.repo),
      thumbnail: parseExternalThumbnail(site, entry.thumbnail, title),
      tags: parseTags(entry),
    };
  });
}

const metaDescription = html => {
  const tag = html.match(/<meta\b[^>]*\bname=["']description["'][^>]*>/i);
  const content = tag && tag[0].match(/\bcontent=(?:"([^"]*)"|'([^']*)')/i);
  return content ? (content[1] ?? content[2] ?? "").trim() : "";
};

const GALLERY_SCRIPT = `
const root = document.documentElement;
const controls = document.querySelector(".gallery-controls");
const filters = document.querySelector(".gallery-filters");
const search = document.querySelector("#gallery-search");
const clearSearch = document.querySelector(".gallery-search-clear");
const status = document.querySelector(".gallery-status");
const empty = document.querySelector(".gallery-empty");
const allButton = document.querySelector("[data-filter-all]");
const moreButton = document.querySelector("[data-more-tags]");
const statusReset = document.querySelector(".gallery-status-row .gallery-reset");
const resetButtons = [...document.querySelectorAll(".gallery-reset")];
const filterButtons = [...document.querySelectorAll(".gallery-filter[data-tag]")];
const cardButtons = [...document.querySelectorAll(".gallery-tag[data-tag]")];
const cards = [...document.querySelectorAll("section[aria-label='Presentations'] > article")].map(el => {
  const tags = [...el.querySelectorAll(".gallery-tag[data-tag]")].map(b => b.dataset.tag);
  const text = [
    el.querySelector("small")?.textContent,
    el.querySelector(".gallery-external-pill")?.textContent,
    el.querySelector("h2")?.textContent,
    el.querySelector("p")?.textContent,
    el.querySelector(".gallery-card-repo")?.textContent,
    ...tags,
  ].filter(Boolean).join(" ").toLowerCase();
  return { el, tags: new Set(tags), text };
});

if (controls && cards.length) {
  root.classList.add("gallery-js");
  controls.hidden = false;

  const knownTags = new Set(filterButtons.map(b => b.dataset.tag));
  const activeTags = new Set();
  let expanded = false;

  const syncUrl = () => {
    try {
      const params = new URLSearchParams();
      const q = search?.value.trim() || "";
      if (q) params.set("q", q);
      for (const tag of activeTags) params.append("tag", tag);
      const qs = params.toString();
      history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
    } catch {}
  };

  const scrollFilterIntoView = key => {
    if (!filters || expanded) return;
    const btn = filterButtons.find(b => b.dataset.tag === key && !b.hidden);
    if (!btn) return;
    const left = btn.offsetLeft - filters.offsetLeft - 12;
    const right = left + btn.offsetWidth + 24;
    if (left < filters.scrollLeft) filters.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
    else if (right > filters.scrollLeft + filters.clientWidth) {
      filters.scrollTo({ left: right - filters.clientWidth, behavior: "smooth" });
    }
  };

  const apply = (writeUrl = true) => {
    const query = search?.value || "";
    const terms = query.trim().toLowerCase().split(/\\s+/).filter(Boolean);
    let shown = 0;

    for (const card of cards) {
      let match = true;
      for (const tag of activeTags) {
        if (!card.tags.has(tag)) { match = false; break; }
      }
      if (match && terms.length) {
        for (const term of terms) {
          if (!card.text.includes(term)) { match = false; break; }
        }
      }
      card.el.hidden = !match;
      if (match) shown++;
    }

    controls.dataset.expanded = String(expanded);
    if (allButton) allButton.setAttribute("aria-pressed", String(activeTags.size === 0));
    let hiddenOverflow = 0;
    for (const btn of filterButtons) {
      const active = activeTags.has(btn.dataset.tag);
      btn.setAttribute("aria-pressed", String(active));
      if ("overflow" in btn.dataset) {
        const hide = !expanded && !active;
        btn.hidden = hide;
        if (hide) hiddenOverflow++;
      }
    }
    if (moreButton) {
      moreButton.hidden = !expanded && hiddenOverflow === 0;
      moreButton.setAttribute("aria-expanded", String(expanded));
      moreButton.textContent = expanded ? "Show fewer" : "+" + hiddenOverflow + " more";
    }
    for (const btn of cardButtons) {
      btn.setAttribute("aria-pressed", String(activeTags.has(btn.dataset.tag)));
    }

    const filtered = activeTags.size > 0 || terms.length > 0;
    controls.dataset.hasQuery = String(query.length > 0);
    if (clearSearch) clearSearch.hidden = query.length === 0;
    if (statusReset) statusReset.hidden = !filtered || shown === 0;
    if (empty) empty.hidden = shown > 0;
    if (status) {
      const noun = cards.length === 1 ? "presentation" : "presentations";
      status.textContent = filtered
        ? "Showing " + shown + " of " + cards.length + " " + noun
        : cards.length + " " + noun;
    }
    if (writeUrl) syncUrl();
  };

  const toggleTag = (key, revealInRail = false) => {
    if (!key) return;
    const adding = !activeTags.has(key);
    if (adding) activeTags.add(key);
    else activeTags.delete(key);
    apply();
    if (adding && revealInRail) scrollFilterIntoView(key);
  };

  const clearAll = () => {
    if (search) search.value = "";
    activeTags.clear();
    apply();
  };

  const params = new URLSearchParams(location.search);
  const initialQuery = params.get("q");
  if (search && initialQuery) search.value = initialQuery;
  for (const raw of params.getAll("tag")) {
    for (const part of raw.split(",")) {
      const key = part.trim().toLowerCase();
      if (key && knownTags.has(key)) activeTags.add(key);
    }
  }

  search?.addEventListener("input", () => apply());
  search?.addEventListener("keydown", event => {
    if (event.key === "Escape" && search.value) {
      event.preventDefault();
      search.value = "";
      apply();
    }
  });
  clearSearch?.addEventListener("click", () => {
    if (search) { search.value = ""; search.focus(); }
    apply();
  });
  allButton?.addEventListener("click", () => {
    if (!activeTags.size) return;
    activeTags.clear();
    apply();
  });
  moreButton?.addEventListener("click", () => {
    expanded = !expanded;
    apply(false);
  });
  for (const btn of resetButtons) btn.addEventListener("click", clearAll);
  for (const btn of filterButtons) btn.addEventListener("click", () => toggleTag(btn.dataset.tag));
  for (const btn of cardButtons) btn.addEventListener("click", () => toggleTag(btn.dataset.tag, true));
  document.addEventListener("keydown", event => {
    if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (search) { event.preventDefault(); search.focus(); }
  });

  for (const img of document.querySelectorAll(".gallery-media-cover img")) {
    img.addEventListener("error", () => { img.hidden = true; });
    if (img.complete && img.naturalWidth === 0) img.hidden = true;
  }

  apply(false);
}
`.trim();

export function gallery(site, talks, { title = "Presentations", description = "", style, github, page: location, external } = {}) {
  if (style && (!publicPath(style).endsWith(".css") || !existsSync(join(site, "shared", style)))) {
    throw new Error(`Missing gallery stylesheet: ${style}`);
  }
  const tagCounts = new Map();
  const recordTags = tags => {
    for (const { key, label } of tags) {
      const entry = tagCounts.get(key);
      if (entry) entry.count++;
      else tagCounts.set(key, { key, label, count: 1 });
    }
  };
  const renderTags = tags => tags.length
    ? `<div class="gallery-card-tags" role="group" aria-label="Labels">${tags.map(({ key, label }) =>
      `<button type="button" class="gallery-tag" data-tag="${escape(key)}" aria-pressed="false"><span>${escape(label)}</span></button>`
    ).join(" ")}</div>`
    : "";
  const localCards = talks.filter(talk => talk.layout.gallery !== "off").map(({ layout, page, title }) => {
    const image = layout.thumbnail || (existsSync(join(site, page, "og.png")) && "og.png");
    const prefix = page ? `./${page}/` : "./";
    if (image && !existsSync(join(site, page, publicPath(image)))) throw new Error(`${page}: missing thumbnail ${image}`);
    const tags = parseTags(layout);
    recordTags(tags);
    const indexHtml = readFileSync(join(site, page, "index.html"), "utf8");
    const cardDescription = layout.description || layout["social-description"] ||
      presentationMetadata(indexHtml).data.description || metaDescription(indexHtml) || "";
    const tagHtml = renderTags(tags);
    return `<article><a class="gallery-card-link" href="${prefix}">
      ${image ? `<div class="gallery-media"><img src="${prefix}${image}" alt="" loading="lazy" decoding="async"></div>` : ""}
      <div class="gallery-card-body"><div class="gallery-card-meta"><small>${escape(layout.category || "Talk")}</small><span class="gallery-card-arrow" aria-hidden="true">&rarr;</span></div>
      <h2>${escape(title)}</h2>
      <p>${escape(cardDescription)}</p></div></a>${tagHtml ? `\n      ${tagHtml}` : ""}</article>`;
  });
  const externalCards = parseExternalEntries(site, external).map(({ title, url, host, description: cardDescription, category, repo, thumbnail, tags }) => {
    recordTags(tags);
    const coverHtml = `<span class="gallery-cover-badge" aria-hidden="true">${escape(repo?.label || host)}</span><strong class="gallery-cover-title" aria-hidden="true">${escape(title)}</strong>`;
    const mediaHtml = thumbnail
      ? `<div class="gallery-media gallery-media-cover">${coverHtml}<img src="${escape(thumbnail.src)}" alt="" loading="lazy" decoding="async"${thumbnail.external ? ` referrerpolicy="no-referrer"` : ""}></div>`
      : `<div class="gallery-media gallery-media-cover" aria-hidden="true">${coverHtml}</div>`;
    const tagHtml = renderTags(tags);
    const sourceHtml = repo
      ? `<div class="gallery-card-source"><a class="gallery-card-repo" href="${escape(repo.href)}" target="_blank" rel="noopener noreferrer">${GITHUB_ICON}<span>${escape(repo.label)}</span></a></div>`
      : "";
    return `<article><a class="gallery-card-link" data-external="true" href="${escape(url)}" target="_blank" rel="noopener noreferrer">
      ${mediaHtml}
      <div class="gallery-card-body"><div class="gallery-card-meta"><div class="gallery-card-kicker"><small>${escape(category)}</small><span class="gallery-external-pill">External</span></div><span class="gallery-card-arrow" aria-hidden="true">&#8599;</span></div>
      <h2>${escape(title)}</h2>
      <p>${escape(cardDescription)}</p></div></a>${tagHtml ? `\n      ${tagHtml}` : ""}${sourceHtml ? `\n      ${sourceHtml}` : ""}</article>`;
  });
  const cards = [...localCards, ...externalCards];
  const allTags = [...tagCounts.values()].sort((a, b) =>
    b.count - a.count || a.label.localeCompare(b.label, "en", { sensitivity: "base" })
  );
  const overflowCount = Math.max(0, allTags.length - VISIBLE_TAG_LIMIT);
  const filterBar = allTags.length
    ? `<div class="gallery-filters" role="group" aria-label="Filter by label">
  <button type="button" class="gallery-filter" data-filter-all aria-pressed="true">All</button>
  ${allTags.map(({ key, label, count }, i) => {
    const overflow = i >= VISIBLE_TAG_LIMIT ? " data-overflow hidden" : "";
    const badge = count > 1 ? ` <small aria-hidden="true">${count}</small>` : "";
    return `<button type="button" class="gallery-filter" data-tag="${escape(key)}" aria-pressed="false"${overflow}>${escape(label)}${badge}</button>`;
  }).join("\n  ")}${overflowCount ? `\n  <button type="button" class="gallery-filter gallery-filter-more" data-more-tags aria-expanded="false">+${overflowCount} more</button>` : ""}
</div>`
    : "";
  const controlsHtml = cards.length
    ? `<div class="gallery-controls" hidden>
<div class="gallery-toolbar">
  <div class="gallery-search">
    <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10.68 11.74a6 6 0 0 1-7.922-8.982 6 6 0 0 1 8.982 7.922l3.04 3.04a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215ZM11.5 7a4.499 4.499 0 1 0-8.997 0A4.499 4.499 0 0 0 11.5 7Z"/></svg>
    <input id="gallery-search" type="search" placeholder="Search titles, topics, or labels..." aria-label="Search presentations" autocomplete="off" spellcheck="false">
    <kbd class="gallery-search-kbd" aria-hidden="true">/</kbd>
    <button type="button" class="gallery-search-clear" aria-label="Clear search" hidden>&times;</button>
  </div>
  <div class="gallery-status-row"><p class="gallery-status" role="status" aria-live="polite"></p><button type="button" class="gallery-reset" hidden>Clear filters</button></div>
</div>
${filterBar}
</div>`
    : "";
  const emptyHtml = cards.length
    ? `<div class="gallery-empty" hidden><p>No presentations match your search or selected labels.</p><button type="button" class="gallery-reset">Clear filters</button></div>`
    : "";
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${escape(title)}</title>${location ? `<base href="${"../".repeat(location.split("/").length)}">` : ""}
<style>
  *{box-sizing:border-box}
  [hidden]{display:none!important}
  html{-webkit-text-size-adjust:100%}
  body{
    margin:0;isolation:isolate;background:var(--paper,#101823);color:var(--ink,#f5f7fc);
    font:1rem/1.55 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;
    -webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;
  }
  .gallery-skip{
    position:fixed;left:1rem;top:1rem;z-index:50;padding:.6rem 1rem;border-radius:999px;
    background:var(--accent,#84f8cf);color:var(--paper,#101823);font-weight:700;text-decoration:none;
    transform:translateY(-200%);opacity:0;pointer-events:none;
  }
  .gallery-skip:focus-visible{transform:none;opacity:1;pointer-events:auto;outline:3px solid var(--ink,#f5f7fc);outline-offset:3px}
  .gallery-backdrop{
    position:fixed;inset:0;overflow:hidden;z-index:-1;pointer-events:none;
    color:var(--gallery-grid,var(--accent,#84f8cf));
    background:
      radial-gradient(ellipse at 82% 8%,color-mix(in srgb,currentColor 16%,transparent),transparent 58%),
      radial-gradient(ellipse at 12% 92%,color-mix(in srgb,currentColor 10%,transparent),transparent 55%);
  }
  .gallery-backdrop::before{
    content:"";position:absolute;top:50%;left:50%;translate:-50% -50%;rotate:15deg;
    width:145vmax;aspect-ratio:1;
    --cell:clamp(24px,2.1vw,40px);--major:calc(5 * var(--cell));
    --line:color-mix(in srgb,currentColor 5.5%,transparent);
    background:
      linear-gradient(var(--line) 1px,transparent 1px) center/var(--cell) var(--cell),
      linear-gradient(90deg,var(--line) 1px,transparent 1px) center/var(--cell) var(--cell),
      linear-gradient(var(--line) 1px,transparent 1px) center/var(--major) var(--major),
      linear-gradient(90deg,var(--line) 1px,transparent 1px) center/var(--major) var(--major);
  }
  @keyframes gallery-turn{to{rotate:375deg}}
  @media (prefers-reduced-motion:no-preference){
    .gallery-backdrop::before{animation:gallery-turn var(--gallery-period,360s) linear infinite}
  }
  @media print,(forced-colors:active){.gallery-backdrop{display:none}}
  main{
    max-width:82rem;margin:auto;
    padding:clamp(1.25rem,5vw,4.25rem) max(clamp(1rem,4vw,3rem),env(safe-area-inset-right)) max(3.5rem,env(safe-area-inset-bottom)) max(clamp(1rem,4vw,3rem),env(safe-area-inset-left));
  }
  header{margin-bottom:clamp(1.5rem,3.5vw,2.5rem)}
  h1,h2{line-height:1.08;letter-spacing:-.04em;margin:0;text-wrap:balance}
  h1{font-size:clamp(2.2rem,5.5vw,4.35rem);font-weight:800}
  h2{font-size:clamp(1.2rem,1.45vw,1.42rem);line-height:1.18;letter-spacing:-.025em;margin-top:.45rem}
  .gallery-header-row{display:flex;align-items:flex-start;justify-content:space-between;gap:1.25rem}
  .gallery-header-row>div{min-width:0}
  .gallery-lead{margin:.7rem 0 0;max-width:58ch;font-size:clamp(1rem,1.6vw,1.2rem);line-height:1.5;opacity:.82;text-wrap:pretty}
  .gallery-github{
    flex:none;width:2.85rem;height:2.85rem;display:grid;place-items:center;border-radius:50%;color:inherit;
    border:1px solid color-mix(in srgb,var(--ink,#f5f7fc) 20%,transparent);
    background:color-mix(in srgb,var(--card,#1c293a) 72%,transparent);
    backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);
    -webkit-tap-highlight-color:transparent;
    transition:background .15s ease,border-color .15s ease,transform .15s ease;
  }
  .gallery-github:hover,.gallery-github:focus-visible{
    background:color-mix(in srgb,var(--accent,#84f8cf) 16%,var(--card,#1c293a));
    border-color:var(--accent,#84f8cf);outline:3px solid var(--accent,#84f8cf);outline-offset:3px;
  }
  .gallery-github svg{width:1.35rem;height:1.35rem;fill:currentColor}
  .gallery-controls{
    position:sticky;top:.75rem;z-index:20;
    display:flex;flex-direction:column;gap:.85rem;
    margin-bottom:clamp(1.5rem,3vw,2.25rem);
    padding:1rem 1.1rem;border-radius:1.15rem;
    border:1px solid color-mix(in srgb,var(--ink,#f5f7fc) 13%,transparent);
    background:color-mix(in srgb,var(--paper,#101823) 76%,var(--card,#1c293a));
    backdrop-filter:blur(18px) saturate(140%);-webkit-backdrop-filter:blur(18px) saturate(140%);
    box-shadow:0 12px 34px -18px rgb(0 0 0 / .6);
  }
  .gallery-controls[data-expanded="true"]{position:static}
  .gallery-toolbar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.75rem 1rem}
  .gallery-search{position:relative;display:flex;align-items:center;flex:1 1 18rem;max-width:34rem;min-width:0}
  .gallery-search svg{position:absolute;left:.95rem;width:1rem;height:1rem;fill:currentColor;opacity:.62;pointer-events:none}
  .gallery-search input{
    width:100%;min-width:0;min-height:2.75rem;padding:.65rem 2.6rem .65rem 2.55rem;border-radius:999px;
    border:1px solid color-mix(in srgb,var(--ink,#f5f7fc) 18%,transparent);
    background:color-mix(in srgb,var(--card,#1c293a) 88%,var(--paper,#101823));
    color:inherit;font:inherit;font-size:1rem;line-height:1.35;
    transition:border-color .15s ease,box-shadow .15s ease,background .15s ease;
  }
  .gallery-search input::placeholder{color:inherit;opacity:.55}
  .gallery-search input:focus-visible{
    outline:none;border-color:var(--accent,#84f8cf);
    box-shadow:0 0 0 3px color-mix(in srgb,var(--accent,#84f8cf) 35%,transparent);
  }
  .gallery-search input::-webkit-search-cancel-button{-webkit-appearance:none;appearance:none}
  .gallery-search-kbd{
    position:absolute;right:.7rem;pointer-events:none;
    font:600 .75rem/1 ui-monospace,SFMono-Regular,Menlo,monospace;
    padding:.25rem .45rem;border-radius:.38rem;opacity:.55;
    border:1px solid color-mix(in srgb,var(--ink,#f5f7fc) 22%,transparent);
    background:color-mix(in srgb,var(--paper,#101823) 50%,transparent);
  }
  .gallery-controls[data-has-query="true"] .gallery-search-kbd,.gallery-search:focus-within .gallery-search-kbd{display:none}
  .gallery-search-clear{
    position:absolute;right:.35rem;width:2.15rem;height:2.15rem;border:0;border-radius:50%;
    background:transparent;color:inherit;font:inherit;font-size:1.3rem;line-height:1;
    display:grid;place-items:center;cursor:pointer;opacity:.75;-webkit-tap-highlight-color:transparent;
  }
  .gallery-search-clear:hover,.gallery-search-clear:focus-visible{opacity:1;background:color-mix(in srgb,var(--ink,#f5f7fc) 12%,transparent);outline:2px solid var(--accent,#84f8cf);outline-offset:1px}
  .gallery-status-row{display:flex;flex-wrap:wrap;align-items:center;gap:.35rem .65rem;min-width:0;max-width:100%}
  .gallery-status{margin:0;font-size:.88rem;opacity:.72;font-variant-numeric:tabular-nums}
  .gallery-reset{
    border:1px solid color-mix(in srgb,var(--accent,#84f8cf) 45%,transparent);border-radius:999px;
    background:color-mix(in srgb,var(--accent,#84f8cf) 12%,transparent);color:inherit;
    font:600 .82rem/1.2 inherit;padding:.4rem .85rem;cursor:pointer;white-space:nowrap;
    -webkit-tap-highlight-color:transparent;transition:background .15s ease,border-color .15s ease;
  }
  .gallery-reset:hover,.gallery-reset:focus-visible{
    background:color-mix(in srgb,var(--accent,#84f8cf) 24%,transparent);
    border-color:var(--accent,#84f8cf);outline:2px solid var(--accent,#84f8cf);outline-offset:2px;
  }
  .gallery-filters{display:flex;flex-wrap:wrap;gap:.45rem;align-items:center}
  .gallery-filter{
    display:inline-flex;align-items:center;gap:.38rem;flex:none;max-width:100%;
    border:1px solid color-mix(in srgb,var(--ink,#f5f7fc) 16%,transparent);border-radius:999px;
    background:color-mix(in srgb,var(--card,#1c293a) 72%,transparent);color:inherit;
    font:500 .84rem/1.2 inherit;padding:.42rem .85rem;cursor:pointer;white-space:nowrap;
    -webkit-tap-highlight-color:transparent;
    transition:background .15s ease,border-color .15s ease,color .15s ease,transform .12s ease;
  }
  .gallery-filter small{font-size:.72rem;font-weight:600;letter-spacing:0;text-transform:none;color:inherit;opacity:.62;font-variant-numeric:tabular-nums}
  .gallery-filter:hover,.gallery-filter:focus-visible{
    border-color:var(--accent,#84f8cf);
    background:color-mix(in srgb,var(--accent,#84f8cf) 12%,var(--card,#1c293a));
    outline:2px solid var(--accent,#84f8cf);outline-offset:2px;
  }
  .gallery-filter[aria-pressed="true"]{
    background:var(--accent,#84f8cf);border-color:var(--accent,#84f8cf);color:var(--paper,#101823);font-weight:700;
  }
  .gallery-filter[aria-pressed="true"] small{opacity:.78}
  .gallery-filter-more{border-style:dashed;opacity:.85}
  section{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,19rem),1fr));gap:clamp(1rem,2vw,1.5rem)}
  article{
    display:flex;flex-direction:column;border-radius:1.1rem;overflow:hidden;
    border:1px solid color-mix(in srgb,var(--ink,#f5f7fc) 11%,transparent);
    background:linear-gradient(180deg,color-mix(in srgb,var(--card,#1c293a) 95%,var(--ink,#f5f7fc) 5%),var(--card,#1c293a));
    box-shadow:0 1px 2px rgb(0 0 0 / .2),0 14px 32px -18px rgb(0 0 0 / .5);
    transition:transform .2s ease,border-color .2s ease,box-shadow .2s ease;
  }
  article:has(.gallery-card-link:is(:hover,:focus-visible)){
    border-color:color-mix(in srgb,var(--accent,#84f8cf) 70%,transparent);
    box-shadow:0 0 0 2px color-mix(in srgb,var(--accent,#84f8cf) 45%,transparent),0 20px 42px -18px rgb(0 0 0 / .65);
  }
  a{text-decoration:none;color:inherit}
  .gallery-card-link{flex:1;display:flex;flex-direction:column;border-radius:0;background:transparent;-webkit-tap-highlight-color:transparent}
  .gallery-card-link:is(:hover,:focus-visible){outline:none}
  .gallery-media{
    position:relative;overflow:hidden;aspect-ratio:16/9;
    background:color-mix(in srgb,var(--paper,#101823) 70%,var(--card,#1c293a));
    border-bottom:1px solid color-mix(in srgb,var(--ink,#f5f7fc) 8%,transparent);
  }
  .gallery-media-cover{
    display:flex;flex-direction:column;justify-content:space-between;gap:.75rem;padding:1.25rem 1.35rem;
    background:
      radial-gradient(circle at 88% 18%,color-mix(in srgb,var(--accent,#84f8cf) 24%,transparent),transparent 54%),
      linear-gradient(color-mix(in srgb,var(--ink,#f5f7fc) 6%,transparent) 1px,transparent 1px) 0 0/22px 22px,
      linear-gradient(90deg,color-mix(in srgb,var(--ink,#f5f7fc) 6%,transparent) 1px,transparent 1px) 0 0/22px 22px,
      linear-gradient(150deg,color-mix(in srgb,var(--paper,#101823) 84%,var(--accent,#84f8cf) 16%),var(--paper,#101823));
  }
  .gallery-cover-badge{
    align-self:flex-start;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
    padding:.22rem .6rem;border-radius:999px;font:600 .72rem/1.3 ui-monospace,SFMono-Regular,Menlo,monospace;
    border:1px solid color-mix(in srgb,var(--accent,#84f8cf) 42%,transparent);
    background:color-mix(in srgb,var(--paper,#101823) 72%,transparent);color:var(--accent,#84f8cf);
  }
  .gallery-cover-title{
    font-size:clamp(1.25rem,2vw,1.65rem);line-height:1.08;letter-spacing:-.035em;font-weight:800;
    color:var(--ink,#f5f7fc);text-wrap:balance;transition:transform .3s ease;
  }
  .gallery-media-cover img{position:absolute;inset:0;z-index:1}
  img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .35s ease}
  .gallery-card-body{flex:1;display:flex;flex-direction:column;padding:1.25rem 1.35rem 1rem}
  .gallery-card-link:last-child .gallery-card-body{padding-bottom:1.35rem}
  .gallery-card-meta{display:flex;align-items:center;justify-content:space-between;gap:.5rem}
  .gallery-card-kicker{display:flex;align-items:center;gap:.45rem;min-width:0;flex-wrap:wrap}
  small{font-size:.74rem;font-weight:700;letter-spacing:.13em;text-transform:uppercase;color:var(--accent,#84f8cf)}
  .gallery-external-pill{
    font-size:.66rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;line-height:1;
    padding:.22rem .48rem;border-radius:999px;
    border:1px solid color-mix(in srgb,var(--ink,#f5f7fc) 20%,transparent);
    background:color-mix(in srgb,var(--ink,#f5f7fc) 8%,transparent);opacity:.82;
  }
  .gallery-card-arrow{font-size:1rem;line-height:1;opacity:.45;transition:transform .2s ease,opacity .2s ease,color .2s ease}
  .gallery-card-link:is(:hover,:focus-visible) .gallery-card-arrow{opacity:1;color:var(--accent,#84f8cf)}
  .gallery-card-body p{margin:.55rem 0 0;font-size:.94rem;line-height:1.52;opacity:.8;text-wrap:pretty}
  .gallery-card-tags{
    display:flex;flex-wrap:wrap;gap:.4rem;
    padding:.85rem 1.35rem 1.2rem;
    border-top:1px solid color-mix(in srgb,var(--ink,#f5f7fc) 8%,transparent);
  }
  .gallery-card-tags:has(+.gallery-card-source){padding-bottom:.85rem}
  .gallery-card-source{
    padding:.65rem 1.35rem 1.05rem;
    border-top:1px solid color-mix(in srgb,var(--ink,#f5f7fc) 8%,transparent);
  }
  .gallery-card-repo{
    display:inline-flex;align-items:center;gap:.45rem;height:auto;max-width:100%;
    padding:.2rem .35rem;margin:-.2rem -.35rem;border-radius:.5rem;background:transparent;
    font:500 .8rem/1.3 ui-monospace,SFMono-Regular,Menlo,monospace;opacity:.72;
    transition:opacity .15s ease,color .15s ease;
  }
  .gallery-card-repo svg{width:.9rem;height:.9rem;flex:none;fill:currentColor}
  .gallery-card-repo span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .gallery-card-repo:is(:hover,:focus-visible){opacity:1;color:var(--accent,#84f8cf);outline:2px solid var(--accent,#84f8cf);outline-offset:2px}
  .gallery-tag{appearance:none;background:none;border:0;padding:0;margin:0;color:inherit;font:inherit;line-height:1;-webkit-tap-highlight-color:transparent}
  .gallery-tag span{
    display:inline-block;border-radius:999px;font-size:.78rem;font-weight:500;line-height:1.35;padding:.24rem .68rem;
    border:1px solid color-mix(in srgb,var(--ink,#f5f7fc) 18%,transparent);
    background:color-mix(in srgb,var(--ink,#f5f7fc) 5%,transparent);
    transition:background .15s ease,border-color .15s ease,color .15s ease;
  }
  .gallery-js .gallery-tag{cursor:pointer}
  .gallery-js .gallery-tag:is(:hover,:focus-visible){outline:none}
  .gallery-js .gallery-tag:is(:hover,:focus-visible) span{
    border-color:var(--accent,#84f8cf);
    background:color-mix(in srgb,var(--accent,#84f8cf) 14%,transparent);
    outline:2px solid var(--accent,#84f8cf);outline-offset:2px;
  }
  .gallery-tag[aria-pressed="true"] span{
    background:var(--accent,#84f8cf);border-color:var(--accent,#84f8cf);color:var(--paper,#101823);font-weight:700;
  }
  .gallery-empty{
    margin:2rem 0;padding:3rem 1.5rem;text-align:center;border-radius:1.15rem;
    border:1px dashed color-mix(in srgb,var(--ink,#f5f7fc) 22%,transparent);
    background:color-mix(in srgb,var(--card,#1c293a) 62%,transparent);
  }
  .gallery-empty p{margin:0 0 1rem;opacity:.85}
  @media (prefers-reduced-motion:no-preference){
    article:has(.gallery-card-link:hover){transform:translateY(-4px)}
    .gallery-card-link:hover img{transform:scale(1.035)}
    .gallery-card-link:is(:hover,:focus-visible) .gallery-card-arrow{transform:translateX(3px)}
    .gallery-card-link[data-external="true"]:is(:hover,:focus-visible) .gallery-card-arrow{transform:translate(2px,-2px)}
    .gallery-filter:active,.gallery-reset:active,.gallery-github:active{transform:scale(.97)}
  }
  @media (prefers-reduced-motion:reduce){
    article,img,.gallery-cover-title,.gallery-card-arrow,.gallery-card-repo,.gallery-filter,.gallery-tag span,.gallery-github,.gallery-reset,.gallery-search input{transition:none}
  }
  @media (pointer:coarse){
    .gallery-search-kbd{display:none}
    .gallery-filter{min-height:2.4rem;padding:.45rem .9rem}
    .gallery-tag span{padding:.32rem .75rem}
  }
  @media (max-width:640px){
    .gallery-search-kbd{display:none}
    header{margin-bottom:1.15rem}
    .gallery-header-row{gap:.85rem}
    .gallery-github{width:2.6rem;height:2.6rem}
    .gallery-controls{top:.5rem;padding:.75rem;gap:.65rem;border-radius:1rem;margin-bottom:1.25rem}
    .gallery-toolbar{gap:.55rem}
    .gallery-search{flex:1 1 100%;max-width:none}
    .gallery-status-row{width:100%;justify-content:space-between}
    .gallery-controls:not([data-expanded="true"]) .gallery-filters{
      flex-wrap:nowrap;overflow-x:auto;overscroll-behavior-x:contain;
      -webkit-overflow-scrolling:touch;scrollbar-width:none;
      margin:0 -.75rem;padding:.15rem .75rem;scroll-padding-inline:.75rem;
    }
    .gallery-controls:not([data-expanded="true"]) .gallery-filters::-webkit-scrollbar{display:none}
    .gallery-card-body{padding:1.05rem 1.1rem .85rem}
    .gallery-card-tags{padding:.75rem 1.1rem 1.05rem}
    .gallery-card-source{padding:.6rem 1.1rem .95rem}
    .gallery-media-cover{padding:1.05rem 1.1rem}
  }
  @media (forced-colors:active){
    .gallery-filter[aria-pressed="true"],.gallery-tag[aria-pressed="true"] span{background:Highlight;color:HighlightText;border-color:Highlight}
    article,a,.gallery-controls{border-color:CanvasText}
  }
</style>${style ? `<link rel="stylesheet" href="./shared/${style}">` : ""}</head>
<body><a class="gallery-skip" href="#presentations">Skip to presentations</a><div class="gallery-backdrop" aria-hidden="true"></div>
<main><header><div class="gallery-header-row"><div><h1>${escape(title)}</h1>${description ? `<p class="gallery-lead">${escape(description)}</p>` : ""}</div>
${github ? `<a class="gallery-github" href="${escape(github)}" target="_blank" rel="noopener noreferrer" aria-label="View source on GitHub" title="View source on GitHub">${GITHUB_ICON}</a>` : ""}</div></header>
${controlsHtml}
<section id="presentations" aria-label="Presentations">${cards.join("\n")}</section>
${emptyHtml}</main>${cards.length ? `<script type="module">\n${GALLERY_SCRIPT}\n</script>` : ""}</body></html>\n`;
}
