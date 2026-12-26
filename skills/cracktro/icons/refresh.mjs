// Network access is confined to this maintainer command, never scaffolding or rendering.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { isMain } from "../is-main.mjs";

const file = name => new URL(name, import.meta.url);
const lock = JSON.parse(readFileSync(file("sources.lock.json")));
const brand = { docker: "#2496ed", npm: "#cb3837", githubactions: "#2088ff", prometheus: "#e6522c" };
async function download(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  const digest = createHash("sha256").update(bytes).digest("hex");
  if (lock[url] !== digest) throw new Error(`Review upstream changes before pinning ${url}: ${digest}`);
  return bytes;
}

function geometry(tag, attrs) {
  if (tag === "path") {
    if (!/^[Mm][MmZzLlHhVvCcSsQqTtAaEe0-9.,+\s-]+$/.test(attrs.d)) throw new Error("Invalid icon path");
    return attrs.d;
  }
  if (tag === "circle" || tag === "ellipse") {
    const x = +attrs.cx, y = +attrs.cy, a = +(attrs.r ?? attrs.rx), b = +(attrs.r ?? attrs.ry);
    return `M${x-a} ${y}a${a} ${b} 0 1 0 ${2*a} 0a${a} ${b} 0 1 0 ${-2*a} 0Z`;
  }
  if (tag !== "rect") throw new Error(`Unsupported SVG element: ${tag}`);
  const { x = 0, y = 0, width: w, height: h, rx: r = 0, ry = r } =
    Object.fromEntries(Object.entries(attrs).map(([k, v]) => [k, Number(v)]));
  if (r !== ry) throw new Error("Unequal corner radii");
  return `M${x+r} ${y}H${x+w-r}a${r} ${r} 0 0 1 ${r} ${r}V${y+h-r}a${r} ${r} 0 0 1 ${-r} ${r}` +
    `H${x+r}a${r} ${r} 0 0 1 ${-r} ${-r}V${y+r}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
}

// Restricted grammar for the locked artwork. Never carry through XML, style, URLs or event attributes.
export function normalize(body) {
  const stack = [{ scale: 1, x: 0, y: 0, attrs: {} }], layers = [];
  const tokens = body.trim().split(/>\s*</);
  for (const token of tokens) {
    const text = token.replace(/^<|>$/g, "");
    if (text === "/g") {
      if (stack.length === 1) throw new Error("Unexpected closing group");
      stack.pop();
      continue;
    }
    const tag = /^\w+/.exec(text)?.[0];
    if (!/^(g|path|rect|circle|ellipse)$/.test(tag)) throw new Error(`Unsupported SVG element: ${tag}`);
    const own = Object.fromEntries([...text.matchAll(/\s+([\w:-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v]));
    const parent = stack.at(-1);
    const attrs = { ...parent.attrs, ...own, ...Object.fromEntries((own.style || "").split(";")
      .filter(item => item.includes(":")).map(item => item.split(":"))) };
    let { scale, x, y } = parent;
    if (own.transform) {
      const m = /^(translate|matrix)\(([-0-9., ]+)\)$/.exec(own.transform);
      if (!m) throw new Error(`Unsupported transform ${own.transform}`);
      const values = m[2].split(",").map(Number);
      const [a, b, c, d, dx, dy] = m[1] === "matrix" ? values : [1, 0, 0, 1, ...values];
      if (b || c || a !== d) throw new Error(own.transform);
      x += dx * scale;
      y += dy * scale;
      scale *= a;
    }
    if (tag === "g") {
      stack.push({ scale, x, y, attrs });
      continue;
    }
    const layer = { d: geometry(tag, own) };
    if (scale !== 1 || x || y) layer.transform = [scale, x, y];
    if (attrs["fill-rule"] === "evenodd") layer.rule = "evenodd";
    for (const key of ["stroke", "fill"]) {
      const value = attrs[key];
      if (!value || value === "none") continue;
      if (!/^(currentColor|#[0-9a-fA-F]{3,8})$/.test(value)) throw new Error(`Invalid paint ${value}`);
      layer[key] = value;
    }
    if (layer.stroke) layer.width = Number(attrs["stroke-width"]);
    if ((!layer.stroke && !layer.fill) || /NaN|Infinity/.test(layer.d) ||
        ![x, y, scale, layer.width ?? 1].every(Number.isFinite)) throw new Error("Invalid icon geometry or paint");
    layers.push(layer);
  }
  if (stack.length !== 1 || !layers.length) throw new Error("Incomplete icon");
  return layers;
}

async function refresh() {
  const files = new Map(await Promise.all(Object.keys(lock).map(async url => [url, await download(url)])));
  const find = suffix => {
    const url = [...files.keys()].find(key => key.includes(suffix));
    if (!url) throw new Error(`Missing source ${suffix}`);
    return [url, files.get(url)];
  };
  const sources = {}, sets = {}, icons = [], assets = {};
  for (const [name, repo] of Object.entries({ lucide: "lucide-icons", devicon: "devicons", octicon: "primer", "simple-icons": null })) {
    const [url, input] = find(`@iconify-json/${name}/`);
    const extract = path => JSON.parse(execFileSync("tar", ["-xzOf", "-", `package/${path}.json`], { input, maxBuffer: 32 << 20 }));
    const info = extract("info");
    sets[name] = extract("icons");
    sources[name] = { url, author: info.author.name, license: info.license.spdx,
      notice: repo ? find(`githubusercontent.com/${repo}/`)[1].toString() : info.license.url };
  }
  const [license, notice] = [...files].find(([url]) => url.includes("kubernetes/community/") && url.endsWith("/LICENSE"));
  const kube = new URL("icons/", license).href;
  sources.k8s = { url: kube, author: "Kubernetes community", license: "Apache-2.0", notice: `Normalized paths and transforms. ${notice}` };
  sources.original = { author: "Cracktro contributors", license: "MIT", url: "https://github.com/githubnext/cracktro" };
  for (const line of readFileSync(file("selection.txt"), "utf8").split(/\r?\n/)) {
    if (!line || line.startsWith("#")) continue;
    const [id, ref, description, keywords, aliases, fallback] = line.split("|");
    const [source, key] = ref.includes(":") ? ref.split(":") : ["lucide", ref];
    const asset = `${source}:${source === "original" ? id : key}`;
    icons.push({ id, asset, description, keywords: keywords.split(" "), aliases: aliases ? aliases.split(" ") : [], fallback: fallback || null });
    if (assets[asset]) continue;
    let body, size;
    if (source === "original") {
      body = `<path d="${key}" stroke="currentColor" stroke-width="2"/>`;
      size = 24;
    } else if (source === "k8s") {
      const svg = find(`unlabeled/${key}.svg`)[1].toString();
      size = Math.max(.../viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg).slice(1).map(Number));
      body = svg.slice(svg.search(/<g\s/), svg.lastIndexOf("</g>") + 4);
    } else {
      const set = sets[source], icon = set.icons[key];
      size = icon.height ?? set.height ?? 16;
      if ((icon.width ?? set.width ?? 16) !== size) throw new Error(`Expected square icon: ${asset}`);
      body = icon.body;
    }
    const layers = normalize(body);
    if (source === "simple-icons") for (const layer of layers) layer.fill = brand[key];
    assets[asset] = { size, layers };
  }
  writeFileSync(file("catalog.json"), JSON.stringify({ sources, icons, assets }, null, 2) + "\n");
}

if (isMain(import.meta.url)) await refresh();
