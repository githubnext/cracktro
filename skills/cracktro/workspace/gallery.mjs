import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { presentationMetadata } from "../build/slides.js";
import { publicPath } from "./discover.mjs";

const escape = text => String(text).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

export function gallery(site, talks, { title = "Presentations", description = "", style, github, page: location } = {}) {
  if (style && (!publicPath(style).endsWith(".css") || !existsSync(join(site, "shared", style)))) {
    throw new Error(`Missing gallery stylesheet: ${style}`);
  }
  const cards = talks.filter(talk => talk.layout.gallery !== "off").map(({ layout, page, title }) => {
    const image = layout.thumbnail || (existsSync(join(site, page, "og.png")) && "og.png");
    const prefix = page ? `./${page}/` : "./";
    if (image && !existsSync(join(site, page, publicPath(image)))) throw new Error(`${page}: missing thumbnail ${image}`);
    const tags = (layout.tags || "").split(",").map(tag => tag.trim()).filter(Boolean);
    const description = layout.description || layout["social-description"] ||
      presentationMetadata(readFileSync(join(site, page, "index.html"), "utf8")).data.description;
    return `<article><a href="${prefix}">
      ${image ? `<img src="${prefix}${image}" alt="" loading="lazy">` : ""}
      <div><small>${escape(layout.category || "Talk")}</small>
      <h2>${escape(title)}</h2>
      <p>${escape(description || "")}</p>
      ${tags.map(tag => `<span>${escape(tag)}</span>`).join(" ")}</div></a></article>`;
  });
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}</title>${location ? `<base href="${"../".repeat(location.split("/").length)}">` : ""}
<style>
  *{box-sizing:border-box}
  body{margin:0;isolation:isolate;background:var(--paper,#101823);color:var(--ink,#f5f7fc);font:1.05rem/1.55 system-ui,sans-serif}
  .gallery-backdrop{
    position:fixed;inset:0;overflow:hidden;z-index:-1;pointer-events:none;
    color:var(--gallery-grid,var(--accent,#84f8cf));
    background:radial-gradient(ellipse at 75% 12%,color-mix(in srgb,currentColor 12%,transparent),transparent 65%),
      radial-gradient(ellipse at 15% 90%,color-mix(in srgb,currentColor 8%,transparent),transparent 55%);
  }
  .gallery-backdrop::before{
    content:"";position:absolute;top:50%;left:50%;translate:-50% -50%;rotate:15deg;
    width:145vmax;aspect-ratio:1;
    --cell:clamp(24px,2.1vw,40px);--major:calc(5 * var(--cell));
    --line:color-mix(in srgb,currentColor 5%,transparent);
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
  main{max-width:78rem;margin:auto;padding:clamp(1.5rem,6vw,5rem)}
  header{margin-bottom:3rem}h1,h2{line-height:1.08;letter-spacing:-.045em;margin:.5rem 0}
  h1{font-size:clamp(2.4rem,6vw,5rem)}h2{font-size:1.75rem}
  .gallery-header-row{display:flex;align-items:flex-start;justify-content:space-between;gap:1.5rem}
  .gallery-header-row>div{min-width:0}
  .gallery-github{flex:none;width:3rem;height:3rem;display:grid;place-items:center;border:1px solid color-mix(in srgb,currentColor 28%,transparent);border-radius:50%;color:inherit}
  .gallery-github:hover,.gallery-github:focus-visible{background:color-mix(in srgb,currentColor 10%,transparent);outline:3px solid var(--accent,#84f8cf);outline-offset:4px}
  .gallery-github svg{width:1.45rem;height:1.45rem;fill:currentColor}
  section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,17rem),1fr));gap:1.4rem}
  a{display:block;height:100%;border-radius:1rem;overflow:hidden;background:var(--card,#1c293a);text-decoration:none;color:inherit}
  a:is(:hover,:focus-visible){outline:3px solid var(--accent,#84f8cf);outline-offset:4px}
  img{width:100%;aspect-ratio:16/9;object-fit:cover;display:block}
  article div{padding:1.6rem}small{font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--accent,#84f8cf)}
  p{opacity:.85}span{display:inline-block;border:1px solid currentColor;border-radius:2rem;font-size:.8rem;padding:.15rem .65rem}
</style>${style ? `<link rel="stylesheet" href="./shared/${style}">` : ""}</head>
<body><div class="gallery-backdrop" aria-hidden="true"></div>
<main><header><div class="gallery-header-row"><div><h1>${escape(title)}</h1><p>${escape(description)}</p></div>
${github ? `<a class="gallery-github" href="${escape(github)}" target="_blank" rel="noopener noreferrer" aria-label="View source on GitHub" title="View source on GitHub"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82A7.65 7.65 0 0 1 8 4.1c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg></a>` : ""}</div></header>
<section aria-label="Presentations">${cards.join("\n")}</section></main></body></html>\n`;
}
