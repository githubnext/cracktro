import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { presentationMetadata } from "../build/slides.js";
import { publicPath } from "./discover.mjs";

const escape = text => String(text).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

export function gallery(site, talks, { title = "Presentations", description = "", style, page: location } = {}) {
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
  section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,17rem),1fr));gap:1.4rem}
  a{display:block;height:100%;border-radius:1rem;overflow:hidden;background:var(--card,#1c293a);text-decoration:none;color:inherit}
  a:is(:hover,:focus-visible){outline:3px solid var(--accent,#84f8cf);outline-offset:4px}
  img{width:100%;aspect-ratio:16/9;object-fit:cover;display:block}
  article div{padding:1.6rem}small{font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--accent,#84f8cf)}
  p{opacity:.85}span{display:inline-block;border:1px solid currentColor;border-radius:2rem;font-size:.8rem;padding:.15rem .65rem}
</style>${style ? `<link rel="stylesheet" href="./shared/${style}">` : ""}</head>
<body><div class="gallery-backdrop" aria-hidden="true"></div>
<main><header><h1>${escape(title)}</h1><p>${escape(description)}</p></header>
<section aria-label="Presentations">${cards.join("\n")}</section></main></body></html>\n`;
}
