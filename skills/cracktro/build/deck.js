// Static diagnostics only: never import or evaluate a consuming repository's deck code.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { deckSource } from "./layout.js";
import { captionsData } from "./slides.js";
import { parseLegacyData } from "./data.js";
import { readPlacement } from "./placement.js";
import { checkImages, renderImages } from "./images.js";

const UNKNOWN = Symbol("dynamic expression");
const identifier = /^[A-Za-z_$][\w$]*$/;

function quoted(source, start) {
  const quote = source[start];
  let i = start + 1, value = "", dynamic = false;
  while (i < source.length && source[i] !== quote) {
    if (quote === "`" && source.startsWith("${", i)) {
      dynamic = true;
      i += 2;
      let depth = 1;
      while (i < source.length && depth) {
        if (['"', "'", "`"].includes(source[i])) i = quoted(source, i).end;
        else if (source.startsWith("//", i)) {
          const end = source.indexOf("\n", i + 2);
          i = end < 0 ? source.length : end + 1;
        } else if (source.startsWith("/*", i)) {
          const end = source.indexOf("*/", i + 2);
          i = end < 0 ? source.length : end + 2;
        } else {
          if (source[i] === "{") depth++;
          if (source[i] === "}") depth--;
          i++;
        }
      }
    } else if (source[i] === "\\") {
      const escape = source[++i];
      if (escape === "u" || escape === "x") {
        const length = escape === "u" ? 4 : 2;
        const hex = source.slice(i + 1, i + 1 + length);
        if (new RegExp(`^[0-9a-f]{${length}}$`, "i").test(hex)) {
          value += String.fromCharCode(parseInt(hex, 16));
          i += length + 1;
          continue;
        }
      }
      value += ({ n: "\n", r: "\r", t: "\t", b: "\b", f: "\f", v: "\v", "0": "\0", "\n": "" })[escape] ?? escape ?? "";
      i++;
    } else value += source[i++];
  }
  return { end: Math.min(i + 1, source.length), value: dynamic ? UNKNOWN : value };
}

// Keep strings as tokens, so comments, CSS and examples inside strings cannot declare metadata.
function tokens(source) {
  const out = [];
  for (let i = 0; i < source.length;) {
    const c = source[i];
    if (/\s/.test(c)) { i++; continue; }
    if (source.startsWith("//", i)) {
      const end = source.indexOf("\n", i + 2);
      i = end < 0 ? source.length : end + 1;
    } else if (source.startsWith("/*", i)) {
      const end = source.indexOf("*/", i + 2);
      i = end < 0 ? source.length : end + 2;
    } else if (c === '"' || c === "'" || c === "`") {
      const { end, value } = quoted(source, i);
      out.push({ text: source.slice(i, end), value, string: true });
      i = end;
    } else if (c === "/" && (!out.length || ["=", "(", "[", "{", ",", ":", "!", "?", ";", "return", "throw", "case", "=>"].includes(out.at(-1).text))) {
      const start = i++;
      let bracket = false;
      while (i < source.length) {
        const char = source[i++];
        if (char === "\\") i++;
        else if (char === "[") bracket = true;
        else if (char === "]") bracket = false;
        else if (char === "/" && !bracket) break;
      }
      while (/[a-z]/i.test(source[i] ?? "")) i++;
      out.push({ text: source.slice(start, i) });
    } else {
      const word = /^(?:[\w$]+|\.\.\.|=>)/.exec(source.slice(i))?.[0] ?? c;
      out.push({ text: word });
      i += word.length;
    }
  }
  return out;
}

// Read the JSON-like subset used by BANDS/TOURS; skip expressions without running them.
function literal(list, start) {
  const token = list[start];
  if (!token) return [UNKNOWN, start];
  if (token.string) return [token.value, start + 1];
  const close = token.text === "{" ? "}" : token.text === "[" ? "]" : "";
  if (!close) return [UNKNOWN, start + 1];
  const entries = [];
  let i = start + 1, complete = true;
  while (i < list.length && list[i].text !== close) {
    let key = String(entries.length);
    if (close === "}") {
      const property = list[i++];
      if ((!property.string && !identifier.test(property.text)) || list[i]?.text !== ":") {
        complete = false;
        break;
      }
      key = property.string ? property.value : property.text;
      i++;
    }
    let value;
    [value, i] = literal(list, i);
    // A literal followed by an operator/call is an expression, not a static value.
    if (![",", close].includes(list[i]?.text)) {
      value = UNKNOWN;
      const stack = [];
      while (i < list.length && (stack.length || ![",", close].includes(list[i].text))) {
        const text = list[i++].text;
        if (["{", "[", "("].includes(text)) stack.push(text);
        else if (["}", "]", ")"].includes(text)) stack.pop();
      }
    }
    entries.push([key, value]);
    if (list[i]?.text === ",") i++;
  }
  return [complete && list[i]?.text === close ? (close === "}" ? Object.fromEntries(entries) : entries.map(([, value]) => value)) : UNKNOWN, i + 1];
}

/** Extract conventional band/tour literals and literal slide placements, without executing deck source. */
export function parseDeckMetadata(source) {
  return metadataFromTokens(tokens(source));
}

function metadataFromTokens(list) {
  const metadata = { bands: {}, solo: {}, tours: {}, groups: {}, links: Object.create(null), last: undefined };
  const placementKeys = ["group", "key", "under"];
  const stack = [];
  let soloMap, depth = 0;
  for (let i = 0; i < list.length; i++) {
    const text = list[i].text;
    if (text === "(" || text === "[") depth++;
    if (text === ")" || text === "]") depth--;
    if (["const", "let", "var"].includes(text) && ["BANDS", "TOURS"].includes(list[i + 1]?.text) && list[i + 2]?.text === "=") {
      const [value, end] = literal(list, i + 3);
      const expression = [".", "[", "(", "?", "+", "-", "*", "/", "&", "|", "=", "!", "%", "<", ">", "in", "instanceof"].includes(list[end]?.text);
      metadata[list[i + 1].text === "BANDS" ? "bands" : "tours"] = expression ? UNKNOWN : value;
    }
    if (["const", "let", "var"].includes(text) && list[i + 1]?.text === "solo" && list[i + 2]?.text === "=") {
      const [value, end] = literal(list, i + 3);
      const expression = [".", "[", "(", "?", "+", "-", "*", "/", "&", "|", "=", "!", "%", "<", ">", "in", "instanceof"].includes(list[end]?.text);
      soloMap = expression ? UNKNOWN : value;
    }
    if (text === "{") {
      let before = i - 1;
      // CracktroSim.attach returns the slide passed as its first argument.
      if (list[before]?.text === "(" && list[before - 1]?.text === "attach" &&
          list[before - 2]?.text === "." && list[before - 3]?.text === "CracktroSim") {
        before -= 4;
        if (list[before]?.text === "." && list[before - 1]?.text === "window") before -= 2;
      }
      while (list[before]?.text === "(") before--;
      const returned = ["return", "=>"].includes(list[before]?.text);
      stack.push({ ids: new Set(), direct: new Map(), nested: new Map(), depth, returned, config: list[i - 1]?.text === "(" && list[i - 2]?.text === "create" });
    } else if (text === "}" && stack.length) {
      const entry = stack.pop();
      const values = field => entry.direct.get(field) ?? entry.nested.get(field);
      if (entry.ids.size === 1 && values("group")) {
        const [id] = entry.ids;
        const placement = field => values(field).size === 1 ? [...values(field)][0] : UNKNOWN;
        Object.defineProperty(metadata.groups, id, { value: placement("group"), enumerable: true, configurable: true, writable: true });
        metadata.links[id] = Object.fromEntries(placementKeys.slice(1).filter(values).map(field => [field, placement(field)]));
      }
      // Only a returned slide's placement crosses scopes; nested DOM/data ids belong to their own objects.
      if (stack.length && !entry.ids.size && (entry.returned || entry.nested.size)) {
        const scope = stack.at(-1).nested;
        for (const field of placementKeys) if (values(field)) scope.set(field, new Set([...(scope.get(field) ?? []), ...values(field)]));
      }
    } else if (stack.at(-1)?.depth === depth && placementKeys.includes(text) &&
        ["{", ","].includes(list[i - 1]?.text) && [",", "}"].includes(list[i + 1]?.text)) {
      stack.at(-1).direct.set(text, new Set([UNKNOWN]));
    } else if (list[i + 1]?.text === ":" && stack.length) {
      const field = list[i].string ? list[i].value : text;
      const entry = stack.at(-1);
      const value = typeof list[i + 2]?.value === "string" && [",", "}"].includes(list[i + 3]?.text) ? list[i + 2].value : UNKNOWN;
      if (field === "id" && typeof value === "string") entry.ids.add(value);
      if (placementKeys.includes(field)) {
        if (!entry.direct.has(field)) entry.direct.set(field, new Set());
        entry.direct.get(field).add(value);
      }
      if (entry.config && field === "last") metadata.last = list[i + 2]?.text === "null" ? undefined : value;
      if (entry.config && field === "bands" && list[i + 2]?.text !== "BANDS") metadata.bands = literal(list, i + 2)[0];
      if (entry.config && field === "solo") {
        metadata.solo = list[i + 2]?.text === "solo" ? soloMap : literal(list, i + 2)[0];
      }
    } else if (stack.at(-1)?.config && text === "solo" && [",", "}"].includes(list[i + 1]?.text)) {
      metadata.solo = soloMap;
    }
  }
  return metadata;
}

// Browser-free builds can index literal kit.h trees exactly. Never guess from
// arbitrary quoted strings (CSS, hidden labels, lifecycle code, dynamic notes).
function literalSearch(properties, fields, name) {
  const property = key => properties.filter(part => name(part[0]) === key);
  const notes = property("notes"), elements = property("el");
  if (elements.length !== 1 || elements[0][1]?.text !== ":" || notes.length > 1 ||
      notes.length && (notes[0].length !== 3 || notes[0][1].text !== ":" || typeof notes[0][2].value !== "string")) return;
  const text = [], normalize = str => str.replace(/\s+/g, " ").trim();
  let title;
  function visit(expr) {
    if (expr.length === 1 && typeof expr[0].value === "string") {
      text.push(expr[0].value);
      return true;
    }
    if (expr.length !== 2 || expr[0].text !== "h" || expr[1].text !== "(") return false;
    const [tag, attrs, ...children] = fields(expr[1]);
    if (tag?.length !== 1 || typeof tag[0].value !== "string" || attrs?.length !== 1 || attrs[0].text !== "{") return false;
    let hidden = false;
    for (const part of fields(attrs[0])) {
      const [key, colon, value] = part;
      if (part.length !== 3 || colon.text !== ":" || typeof value.value !== "string") return false;
      if (name(key) === "class" && value.value.split(/\s+/).includes("line")) return false;
      if (name(key) === "aria-hidden") hidden = value.value === "true";
      if (!["class", "id", "role", "aria-label", "aria-hidden", "style"].includes(name(key))) return false;
    }
    const start = text.length, tagName = tag[0].value.toLowerCase();
    if (tagName === "br") text.push(" ");
    if (!children.every(visit)) return false;
    if (/^h[123]$/.test(tagName)) title ??= normalize(text.slice(start).join("")).replace(/ ([,.])/g, "$1");
    if (hidden || tagName === "style" || tagName === "script") text.length = start;
    return true;
  }
  if (visit(elements[0].slice(2))) return {
    title: title ?? "", body: normalize(text.join(" ")), notes: normalize(notes[0]?.[2].value ?? ""),
  };
}

// Unlike band diagnostics, routing must identify the actual builder result.
// Group delimiters so commas and spreads in child elements stay local.
function previewRoute(list, id) {
  const stack = [];
  let module;
  for (const [i, token] of list.entries()) {
    if (["}", ")", "]"].includes(token.text)) {
      if (!stack.length || (stack.at(-1) === module?.children && list[i + 1]?.text !== ")")) return;
      stack.pop();
      continue;
    }
    stack.at(-1)?.push(token);
    if (["{", "(", "["].includes(token.text)) {
      token.children = [];
      stack.push(token.children);
      if (token.text === "{" && list[i - 1]?.text === "(" && list[i - 2]?.text === "slide" &&
          list[i - 3]?.text === "." && list[i - 4]?.text === "CracktroDeck") {
        if (module) return;
        module = token;
      }
    }
  }
  if (!module || stack.length) return;

  const fields = object => {
    const parts = [[]];
    for (const token of object.children) {
      if (token.text === ",") parts.push([]);
      else parts.at(-1).push(token);
    }
    return parts.filter(part => part.length);
  };
  const name = token => token.string ? token.value : token.text;
  const props = fields(module);
  if (props.some(([key, next]) => (!key.string && !identifier.test(key.text)) ||
      (next && ![":", "("].includes(next.text)))) return;
  const builds = props.filter(([key]) => name(key) === "build");
  const ids = props.filter(([key]) => name(key) === "id");
  if (builds.length !== 1 || ids.length !== 1 || ids[0].length !== 3 || ids[0][2].value !== id) return;
  const build = builds[0];
  const method = build.length === 3 && build[1].text === "(";
  const arrow = build.length === 5 && build[1].text === ":" && build[3].text === "=>";
  if (!method && !arrow) return;
  const params = build[method ? 1 : 2], body = build.at(-1);
  let result = body;
  if (body.text === "{") {
    const statements = body.children;
    const end = statements.length - (statements.at(-1)?.text === ";" ? 1 : 0);
    if (statements[end - 2]?.text !== "return") return;
    result = statements[end - 1];
    // An earlier branch may return a completely different placement.
    const returns = block => block.some((t, i) => t.text === "return" ||
      (t.text === "{" && block[i - 1]?.text !== "=>" && returns(t.children)));
    if (returns(statements.slice(0, end - 2))) return;
  }
  if (result.text === "(" && result.children.length === 1) result = result.children[0];
  if (result.text !== "{") return;

  // Only built-in controllers, taken directly from the kit, have a known
  // placement-free shape. Before the spread, only allow the binding and
  // the use itself; lifecycle methods can still use the controller later.
  const kit = params.children?.[0];
  function controller(expr) {
    const prefix = list.slice(list.indexOf(params), list.indexOf(expr[0]) + 1);
    const usedTwice = key => prefix.filter(t => t.text === key ||
      (t.string && t.value === UNKNOWN && t.text.includes(key))).length === 2;
    if (expr.length === 1 && body.text === "{" && usedTwice(expr[0].text)) {
      const i = body.children.findIndex(t => t.text === expr[0].text);
      if (body.children[i - 1]?.text !== "const" || body.children[i + 1]?.text !== "=" ||
          body.children[i + 4]?.text !== ";") return false;
      expr = body.children.slice(i + 2, i + 4);
    }
    const key = expr[0]?.text;
    return expr.length === 2 && expr[1].text === "(" && ["stepper", "reveal", "compare"].includes(key) &&
      kit?.text === "{" && fields(kit).some(part => part.length === 1 && part[0].text === key) && usedTwice(key);
  }
  const route = {};
  for (const part of fields(result)) {
    const [key, separator, value] = part;
    if (key.text === "..." && controller(part.slice(1))) continue;
    if ((!key.string && !identifier.test(key.text)) ||
        ["__proto__", "lock", "soundtrack", "definition", "spatial"].includes(name(key))) return;
    if (separator && ![":", "("].includes(separator.text)) return;
    if (!["group", "key", "under"].includes(name(key))) continue;
    if (part.length !== 3 || separator.text !== ":" || typeof value.value !== "string" || Object.hasOwn(route, name(key))) return;
    route[name(key)] = value.value;
  }
  if (Object.hasOwn(route, "group")) {
    if (kit?.text === "{" && fields(kit).some(part => part.length === 1 && part[0].text === "h"))
      route.search = literalSearch(fields(result), fields, name);
    return route;
  }
}

// A routing hint lets the stage place an unbuilt module. Keep the original
// registration path for dynamic placement and features needed before entry.
export function syncPreviewRoutes(html, deck, slides) {
  const routes = [];
  for (const { id } of slides) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) continue;
    const file = join(deck, "deck", `${id}.js`);
    if (!existsSync(file)) continue;
    const list = tokens(readFileSync(file, "utf8"));
    if (list.some((t, i) => {
      const name = t.string ? t.value : t.text;
      const next = list[i + 1]?.text;
      return ["lock", "soundtrack", "definition", "spatial"].includes(name) &&
        (next === ":" || (!t.string && [",", "}", "."].includes(next)));
    })) continue;
    const route = previewRoute(list, id);
    if (route) {
      if (list.some(t => ["prewarm", "lazyEngine", "scene3D", "shader"].includes(t.text))) route.prewarm = true;
      routes.push([id, route]);
    }
  }
  const clean = html.replace(/\r?\n    <meta name="cracktro-preview-(?:routes|frames)" content="[^"]*">/g, "");
  if (!routes.length) return clean;
  const tag = `<meta name="cracktro-preview-routes" content="${encodeURIComponent(JSON.stringify(routes))}">`;
  // Keep charset in the first 1024 bytes and the loader's first-paint CSS last.
  return clean.replace(/<title\b[^>]*>[^<]*<\/title>/i, title => title + (html.includes("\r\n") ? "\r\n" : "\n") + "    " + tag);
}

// Tours with this many stops or fewer should list content slides, not bands with header slides (mechanics-ui.md §Tours).
const SHORT_TOUR = 10;
const record = value => value && typeof value === "object" && !Array.isArray(value);
const strings = value => Array.isArray(value) && value.every(id => typeof id === "string");

const normalizeTitle = text => text.trim().replace(/\s+/gu, " ").toLowerCase();

export function inspectBands(deck, slides) {
  const source = deck && join(deck, "deck.js");
  const metadata = source && existsSync(source) ? parseDeckMetadata(deckSource(deck)) : { bands: {}, tours: {}, groups: {} };
  const warnings = [];
  const titles = new Map();
  const ids = new Set(slides.map(slide => slide.id));
  const groups = new Map(Object.entries(metadata.groups).filter(([id, group]) => ids.has(id) && typeof group === "string"));
  const index = deck && join(deck, "index.html");
  if (index && existsSync(index)) {
    const placement = readPlacement(readFileSync(index, "utf8"));
    for (const [id, { group }] of placement.slides ?? []) if (ids.has(id)) groups.set(id, group);
  }
  const headers = new Set();
  if (record(metadata.bands)) for (const [band, spec] of Object.entries(metadata.bands)) {
    const title = Array.isArray(spec) ? spec[0] : spec?.title;
    if (typeof title === "string" && title.trim()) titles.set(band, title);
    const id = Array.isArray(spec) ? spec[2] : record(spec) ? spec.id : undefined;
    if (typeof id === "string") {
      if (!ids.has(id)) warnings.push(`${source}: band "${band}" names unknown header slide id: ${id}`);
      else {
        groups.set(id, band);
        headers.add(id);
      }
    }
  }
  for (const slide of slides) {
    const band = /^Band header \(([^)]*)\):/.exec(slide.summary)?.[1];
    if (band) headers.add(slide.id);
    if (band && !groups.has(slide.id)) groups.set(slide.id, band);
    const group = groups.get(slide.id);
    if (headers.has(slide.id) && !titles.has(group)) titles.set(group, slide.heading || band);
  }
  const order = [], titleErrors = [];
  let current = "(unbanded)";
  for (const slide of slides) {
    current = groups.get(slide.id) ?? current;
    if (order.at(-1)?.band !== current) order.push({ band: current, slides: [] });
    order.at(-1).slides.push(slide.id);
    const title = titles.get(current);
    if (!title || !slide.heading || headers.has(slide.id)) continue;
    const heading = normalizeTitle(slide.heading), prefix = normalizeTitle(title);
    if (heading.startsWith(prefix) && !/^[\p{L}\p{M}\p{N}_]/u.test(heading.slice(prefix.length))) {
      titleErrors.push(`#${slide.id}: heading starts with band title "${title}"; lead with the slide's takeaway instead`);
    }
  }
  return { source, metadata, ids, groups, headers, order, warnings, titleErrors };
}

/** Return warnings and canonical band -> slide order, without changing source files. */
export function inspectImageBundle(deck, ids, source = deck) {
  const manifest = checkImages(deck);
  const script = join(deck, "images.js");
  if (source !== deck && JSON.stringify(manifest) !== JSON.stringify(checkImages(source)))
    throw new Error("missing-provenance: published images.json differs from source");
  if (!manifest) {
    if (existsSync(script) && /\bCracktroImages\b/.test(readFileSync(script, "utf8")))
      throw new Error("missing-provenance: images.js without images.json");
    return;
  }
  for (const asset of manifest.assets) for (const id of asset.slides) {
    if (!ids.has(id)) throw new Error(`images.json: ${asset.id} references unknown slide ${id}`);
  }
  const sourceScript = join(source, "images.js");
  if (existsSync(sourceScript) && (!existsSync(script) || readFileSync(script, "utf8").replace(/\r\n/g, "\n") !== renderImages(manifest)))
    throw new Error("missing-provenance: missing or stale images.js; run build/cli.mjs --images");
  if (!/<script\b[^>]*\bsrc=["'](?:\.\/)?images\.js["']/i.test(readFileSync(join(deck, "index.html"), "utf8")))
    throw new Error("missing-provenance: load images.js before slide scripts");
  return manifest;
}

export function inspectDeck(deck, slides, slidesFile = "slides.md") {
  const { source, metadata, ids, groups, headers, order, warnings, titleErrors } = inspectBands(deck, slides);
  if (deck) {
    const manifest = inspectImageBundle(deck, ids);
    for (const slide of slides) for (const citation of slide.bibliography ?? []) {
      const id = citation.display === "historical" ? citation.ref : citation.chart;
      if (!id) continue;
      const asset = manifest?.assets.find(item => item.id === id);
      if (asset?.source !== "authentic" || !asset.slides.includes(slide.id))
        throw new Error(`#${slide.id}: ${citation.chart ? "PDF chart" : "historical image"} ${id} needs a matching authentic images.json asset for this slide`);
    }
  }
  warnings.push(...titleErrors);
  const bandIds = new Set(groups.values());
  if (record(metadata.bands) && bandIds.size) for (const band of Object.keys(metadata.bands)) {
    if (!bandIds.has(band)) warnings.push(`${source}: band "${band}" matches no slide`);
  }
  if (record(metadata.tours)) for (const [name, spec] of Object.entries(metadata.tours)) {
    if (!record(spec)) {
      warnings.push(`${source}: tour "${name}" cannot be checked statically; use a literal object with slides/bands arrays`);
      continue;
    }
    for (const [key, alias, known] of [["slides", "s", ids], ["bands", "b", bandIds]]) {
      const values = spec[key] ?? spec[alias];
      if (values === undefined) continue;
      if (!strings(values)) warnings.push(`${source}: tour "${name}" ${key} cannot be checked statically; use a literal array of ids`);
      else {
        const missing = values.filter(id => !known.has(id));
        if (missing.length && (key === "slides" || bandIds.size)) warnings.push(`${source}: tour "${name}" names unknown ${key === "slides" ? "slide" : "band"} ids: ${missing.join(", ")}`);
        else if (key === "bands" && !bandIds.size && values.length) warnings.push(`${source}: tour "${name}" band ids cannot be checked statically; no literal slide groups found`);
      }
    }
    // A tour stop should show content: a listed header id, or a band that brings its header into a short tour, spends a stop on a title card.
    const listed = spec.slides ?? spec.s, named = spec.bands ?? spec.b;
    const tourSlides = strings(listed) ? listed : [], tourBands = strings(named) ? named : [];
    const listedHeaders = tourSlides.filter(id => headers.has(id));
    if (listedHeaders.length) warnings.push(`${source}: tour "${name}" stops on band header slides: ${listedHeaders.join(", ")}; list content slide ids instead`);
    const headed = record(metadata.bands) ? tourBands.filter(band => Object.hasOwn(metadata.bands, band)) : [];
    if (headed.length) {
      const stops = new Set(tourSlides);
      for (const [id, group] of groups) if (tourBands.includes(group)) stops.add(id);
      if (stops.size <= SHORT_TOUR) warnings.push(`${source}: tour "${name}" has ${stops.size} stops and its bands bring band header slides (${headed.join(", ")}); list content slide ids in slides instead of bands`);
    }
  }
  for (const key of ["bands", "tours"]) if (!record(metadata[key])) warnings.push(`${source}: ${key.toUpperCase()} cannot be checked statically; use a literal object`);

  const captionsFile = join(deck, "captions.js");
  const captionsJson = join(deck, "captions.json");
  if (existsSync(captionsJson) || existsSync(captionsFile)) {
    let source;
    try {
      source = existsSync(captionsJson)
        ? JSON.parse(readFileSync(captionsJson, "utf8"))
        : parseLegacyData(readFileSync(captionsFile, "utf8"), "CracktroCaptions");
    } catch { source = null; }
    const expected = captionsData(slides);
    // Pre-preview generators omitted composition hints. Still report
    // changed or missing authored art, and partial refreshes of newer decks.
    if (!slides.some(s => s.preview || source?.reading?.[s.id]?.preview))
      for (const meta of Object.values(expected.reading)) delete meta.preview;
    if (JSON.stringify(source) !== JSON.stringify(expected)) {
      const name = existsSync(captionsJson) ? "captions.json" : "captions.js";
      warnings.push(`${join(deck, name)}: stale source ${name} differs from ${slidesFile}; build/dev captions are regenerated without changing source. Run scaffold.mjs --reading to refresh the source copy`);
    }
  }
  return { metadata, order, warnings };
}
