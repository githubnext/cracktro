#!/usr/bin/env node
import { isMain } from "../is-main.mjs";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { withDeckPage, walkSlides } from "./shoot.mjs";
import { inspectImages } from "./images.mjs";
import createDebug from "../debug.mjs";

const dbg = createDebug("cracktro:overflow");

export const HELP = `Usage: node <skill-dir>/verify/overflow.mjs <url> [ids] [options]

Check the initial frame and every consumed step for content outside the scaled
slide stage (normally 1920x1080), obvious text overlap, text crossed by a
graphic, and text bleeding out of the card, pill or panel that frames it, using
shoot.mjs's browser and settled traversal. Also check registered images and visible Made by AI disclosures.
ids is an optional comma-separated list of stable slide ids (or more arguments).

  --json <file>     Save the complete report as JSON
  --tolerance <px>  Allowed overflow in unscaled stage pixels (default: 1)
  --timeout <ms>    Load/settle/assets timeout (default: 10000)
  --max-steps <n>   Safety limit per slide (default: 1000)
  --help            Show help without requiring a browser

Exit 0: fits; 1: overflow, text overlap, text bleed or image error; 2: browser, URL, runtime or other tool error.
Mark intentional decoration with data-cracktro-overflow="ignore" on the element
or a containing group. Hidden content and content clipped by inner containers
are ignored; the slide/stage/viewport edge itself does not excuse lost content.
Checks DOM text ranges (including SVG text), painted boxes and SVG geometry, not
canvas pixels, filter/shadow effects, pseudo-elements or arbitrary clip shapes.
A graphic crossing is a visible SVG mark, image, canvas, tinted box or frame
border painted through the middle of a text line, either in front of the text or
behind it when the text runs off the graphic's edge; labels sitting wholly on a
plate, faint marks, and marks hidden behind the text's own panel are allowed.
Mark intentional overlaps with data-cracktro-overlap="ignore"; this does not
disable overflow findings. A bleed is visible text extending past the nearest
ancestor with a background, border or box-shadow (stopping at unframed absolute or
fixed labels); mark intentional cases with data-cracktro-bleed="ignore".

Uses an existing optional playwright, @playwright/test or playwright-core install
like verify/shoot.mjs; no dependency is installed. Install its Chromium separately
or set CHROME_PATH. Browser flags: CRACKTRO_SHOOT_CHROME_ARGS.
`;

export function parseCLI(args) {
  const { values, positionals } = parseArgs({
    args, allowPositionals: true,
    options: {
      help: { type: "boolean" }, json: { type: "string" },
      tolerance: { type: "string", default: "1" },
      timeout: { type: "string", default: "10000" },
      "max-steps": { type: "string", default: "1000" },
    },
  });
  if (values.help) return { help: true };
  if (!positionals.length) throw new Error("A deck URL is required. Use --help for usage.");
  const url = new URL(positionals[0]);
  if (!["http:", "https:", "file:"].includes(url.protocol)) throw new Error("Deck URL must use http:, https: or file:.");
  const timeout = Number(values.timeout), maxSteps = Number(values["max-steps"]), tolerance = Number(values.tolerance);
  if (!Number.isSafeInteger(timeout) || timeout <= 0 || !Number.isSafeInteger(maxSteps) || maxSteps <= 0) throw new Error("--timeout and --max-steps must be positive integers.");
  if (!values.tolerance.trim() || !Number.isFinite(tolerance) || tolerance < 0) throw new Error("--tolerance must be a finite nonnegative number.");
  return { url: url.href, ids: positionals.slice(1).flatMap(s => s.split(",")).filter(Boolean), timeout, maxSteps, tolerance, json: values.json && resolve(values.json) };
}

// Self-contained so Playwright (or another browser driver) can evaluate it in the page.
export function inspectOverflow({ tolerance = 1 } = {}) {
  const deck = window.CracktroDeck.deck(), state = deck.state();
  const stage = document.querySelector(".stage"), slide = deck.slides?.[state.index]?.el || stage?.querySelector(".slide.active");
  if (!stage || !slide || !stage.contains(slide)) throw new Error("No active slide inside .stage.");
  const stageRect = stage.getBoundingClientRect(), width = stage.offsetWidth, height = stage.offsetHeight;
  const scaleX = stageRect.width / width, scaleY = stageRect.height / height;
  if (!(scaleX > 0 && scaleY > 0)) throw new Error("The slide stage has no rendered size.");
  const styles = new Map(), hidden = new Map(), findings = new Map(), bleeds = new Map(), boxes = new Map();
  const textRects = [], covers = [], graphics = [];
  const style = el => {
    if (!styles.has(el)) styles.set(el, getComputedStyle(el));
    return styles.get(el);
  };
  const fullyClipped = s => /^inset\(50%(?:\s+50%){0,3}\)$/.test(s.clipPath) || /^rect\(0px[, ]+0px[, ]+0px[, ]+0px\)$/.test(s.clip);
  const skip = el => {
    if (!el || el === stage) return false;
    if (hidden.has(el)) return hidden.get(el);
    const s = style(el);
    // visibility may be explicitly restored on descendants, unlike display/opacity.
    const result = el.getAttribute("data-cracktro-overflow") === "ignore" || s.display === "none" ||
      Number(s.opacity) === 0 || s.contentVisibility === "hidden" ||
      fullyClipped(s) ||
      /^(defs|clipPath|mask|marker|pattern|symbol|title|desc)$/i.test(el.localName) || skip(el.parentElement);
    hidden.set(el, result);
    return result;
  };
  const selector = el => {
    const parts = [];
    for (let node = el; node && node !== stage && parts.length < 5; node = node.parentElement) {
      if (node.id) { parts.unshift(`#${CSS.escape(node.id)}`); break; }
      let part = node.localName + [...node.classList].slice(0, 2).map(c => `.${CSS.escape(c)}`).join("");
      const peers = node.parentElement && [...node.parentElement.children].filter(n => n.localName === node.localName);
      if (peers?.length > 1) part += `:nth-of-type(${peers.indexOf(node) + 1})`;
      parts.unshift(part);
    }
    return parts.join(" > ");
  };
  const round = n => Math.round(n * 100) / 100;
  const containingBlocks = new Map();
  const containingBlock = el => {
    if (containingBlocks.has(el)) return containingBlocks.get(el);
    const position = style(el).position;
    let block = null;
    if (position === "absolute" || position === "fixed") {
      for (let ancestor = el.parentElement; ancestor; ancestor = ancestor.parentElement) {
        const s = style(ancestor);
        const transformed = [s.transform, s.perspective, s.filter, s.backdropFilter, s.translate, s.rotate, s.scale].some(value => value && value !== "none");
        const contained = /\b(layout|paint|strict|content)\b/.test(s.contain) ||
          /\b(transform|perspective|filter|backdrop-filter|translate|rotate|scale|contain)\b/.test(s.willChange) || s.contentVisibility === "auto";
        if (transformed || contained || (position === "absolute" && s.position !== "static")) { block = ancestor; break; }
      }
    }
    containingBlocks.set(el, block);
    return block;
  };
  const escapesOverflow = (el, ancestor) => {
    for (let node = el; node && node !== ancestor; node = node.parentElement) {
      if (!/^(absolute|fixed)$/.test(style(node).position)) continue;
      const block = containingBlock(node);
      if (!block || !ancestor.contains(block)) return true;
    }
    return false;
  };
  const check = (el, raw, kind, { ownClip = false, cover = false, graphic = "", text = "" } = {}) => {
    if (!(raw.width > 0 && raw.height > 0)) return;
    const rect = { left: raw.left, top: raw.top, right: raw.right, bottom: raw.bottom };
    // Ignore clipping at the slide or viewport boundary: that is the fit failure.
    for (let ancestor = ownClip ? el : el.parentElement; ancestor && ancestor !== stage && ancestor !== slide; ancestor = ancestor.parentElement) {
      const s = style(ancestor), box = ancestor.getBoundingClientRect();
      // Out-of-flow descendants escape overflow clips between them and their containing block.
      if (!escapesOverflow(el, ancestor)) {
        if (/^(hidden|clip|auto|scroll)$/.test(s.overflowX)) { rect.left = Math.max(rect.left, box.left); rect.right = Math.min(rect.right, box.right); }
        if (/^(hidden|clip|auto|scroll)$/.test(s.overflowY)) { rect.top = Math.max(rect.top, box.top); rect.bottom = Math.min(rect.bottom, box.bottom); }
      }
      if (s.clip !== "auto" || s.clipPath !== "none") {
        rect.left = Math.max(rect.left, box.left); rect.right = Math.min(rect.right, box.right);
        rect.top = Math.max(rect.top, box.top); rect.bottom = Math.min(rect.bottom, box.bottom);
        if (fullyClipped(s)) return;
      }
    }
    if (rect.left >= rect.right || rect.top >= rect.bottom) return;
    if (text || cover || graphic) {
      const visible = {
        left: Math.max(rect.left, stageRect.left, 0),
        top: Math.max(rect.top, stageRect.top, 0),
        right: Math.min(rect.right, stageRect.right, window.innerWidth),
        bottom: Math.min(rect.bottom, stageRect.bottom, window.innerHeight),
      };
      if (visible.left < visible.right && visible.top < visible.bottom && !el.closest('[data-cracktro-overlap="ignore"]')) {
        if (text || cover) (text ? textRects : covers).push({ el, rect: visible, text });
        if (graphic) graphics.push({ el, rect: visible, mode: graphic, cover });
      }
    }
    if (text) bleed(el, rect, text);
    const bounds = {
      left: (rect.left - stageRect.left) / scaleX, top: (rect.top - stageRect.top) / scaleY,
      right: (rect.right - stageRect.left) / scaleX, bottom: (rect.bottom - stageRect.top) / scaleY,
    };
    const overflow = { left: Math.max(0, -bounds.left), top: Math.max(0, -bounds.top), right: Math.max(0, bounds.right - width), bottom: Math.max(0, bounds.bottom - height) };
    if (!Object.values(overflow).some(n => n > tolerance)) return;
    let finding = findings.get(el);
    if (!finding) {
      finding = { selector: selector(el), kinds: [], text: (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 120), bounds: {}, overflow: {} };
      findings.set(el, finding);
    }
    if (!finding.kinds.includes(kind)) finding.kinds.push(kind);
    for (const [edge, n] of Object.entries(bounds)) finding.bounds[edge] = round(finding.bounds[edge] == null ? n : (edge === "left" || edge === "top" ? Math.min : Math.max)(finding.bounds[edge], n));
    for (const [edge, n] of Object.entries(overflow)) finding.overflow[edge] = round(Math.max(finding.overflow[edge] || 0, n));
  };
  const alpha = color => {
    if (transparent(color)) return 0;
    const slash = color.match(/\/\s*([\d.]+)(%?)\s*\)$/), legacy = color.match(/^rgba\((?:[^,]*,){3}\s*([\d.]+)(%?)\s*\)$/), m = slash || legacy;
    return m ? Number(m[1]) / (m[2] ? 100 : 1) : 1;
  };
  const transparent = color => color === "transparent" || /^rgba\([^)]*,\s*0(?:\.0+)?\s*\)$/.test(color) || /\/\s*0(?:\.0+)?\s*\)$/.test(color);
  const paintedBox = s => !transparent(s.backgroundColor) || s.backgroundImage !== "none" || s.boxShadow !== "none" ||
    ["Top", "Right", "Bottom", "Left"].some(edge => parseFloat(s[`border${edge}Width`]) > 0 && s[`border${edge}Style`] !== "none" && !transparent(s[`border${edge}Color`]));
  // The nearest visible card, pill or panel that frames this text. Deliberately positioned
  // (absolute/fixed) labels without their own frame are placed outside on purpose.
  const boxOf = el => {
    if (boxes.has(el)) return boxes.get(el);
    let box = null;
    for (let node = el; node && node !== slide && node !== stage; node = node.parentElement) {
      const s = style(node);
      if (node.namespaceURI !== "http://www.w3.org/2000/svg" && s.display !== "contents" && paintedBox(s)) {
        const r = node.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) { box = node; break; }
      }
      if (/^(absolute|fixed)$/.test(s.position)) break;
    }
    boxes.set(el, box);
    return box;
  };
  const bleed = (el, rect, text) => {
    const box = boxOf(el);
    if (!box || el.closest('[data-cracktro-bleed="ignore"]')) return;
    const b = box.getBoundingClientRect();
    // A text range covers the font's content area, which can exceed a tight line box.
    // Measure the smaller of the two, so tight line-heights in snug pills are not defects.
    const lineHeight = parseFloat(style(el).lineHeight) * scaleY;
    const trim = el.namespaceURI !== "http://www.w3.org/2000/svg" && lineHeight > 0 ? Math.max(0, (rect.bottom - rect.top - lineHeight) / 2) : 0;
    const out = {
      left: (b.left - rect.left) / scaleX, top: (b.top - rect.top - trim) / scaleY,
      right: (rect.right - b.right) / scaleX, bottom: (rect.bottom - trim - b.bottom) / scaleY,
    };
    for (const edge of Object.keys(out)) if (out[edge] <= tolerance) out[edge] = 0;
    if (!Object.values(out).some(n => n > 0)) return;
    if (!bleeds.has(el)) bleeds.set(el, { selector: selector(el), text, boxSelector: selector(box), overflow: {} });
    const entry = bleeds.get(el);
    for (const [edge, n] of Object.entries(out)) entry.overflow[edge] = round(Math.max(entry.overflow[edge] || 0, n, 0));
  };
  const svgRect = (el, rect) => {
    const s = style(el), matrix = el.getScreenCTM?.();
    if (!matrix || s.stroke === "none" || transparent(s.stroke) || Number(s.strokeOpacity) === 0) return rect;
    const half = parseFloat(s.strokeWidth) / 2;
    const x = half * Math.hypot(matrix.a, matrix.c), y = half * Math.hypot(matrix.b, matrix.d);
    return { left: rect.left - x, top: rect.top - y, right: rect.right + x, bottom: rect.bottom + y, width: rect.width + x * 2, height: rect.height + y * 2 };
  };
  for (const el of [slide, ...slide.querySelectorAll("*")]) {
    if (skip(el)) continue;
    const s = style(el);
    if (s.visibility === "hidden" || s.visibility === "collapse") continue;
    const svg = el.namespaceURI === "http://www.w3.org/2000/svg";
    const svgPainted = (s.fill !== "none" && !transparent(s.fill) && Number(s.fillOpacity) !== 0) ||
      (s.stroke !== "none" && !transparent(s.stroke) && Number(s.strokeOpacity) !== 0);
    if (svg) {
      if (!/^(svg|g|a|switch|text|tspan|textPath|foreignObject)$/i.test(el.localName) &&
          svgPainted) check(el, svgRect(el, el.getBoundingClientRect()), "svg", { graphic: "svg" });
    } else {
      const background = !transparent(s.backgroundColor) || s.backgroundImage !== "none";
      const painted = background ||
        ["Top", "Right", "Bottom", "Left"].some(edge => parseFloat(s[`border${edge}Width`]) > 0 && s[`border${edge}Style`] !== "none" && !transparent(s[`border${edge}Color`])) ||
        /^(IMG|VIDEO|CANVAS|IFRAME|INPUT|SELECT|TEXTAREA|BUTTON|OBJECT|EMBED)$/.test(el.tagName);
      // Graphics: replaced content and visibly tinted boxes paint their whole box; frames paint only their borders.
      const graphic = /^(IMG|VIDEO|CANVAS|OBJECT|EMBED)$/.test(el.tagName) || alpha(s.backgroundColor) >= .1 ? "rect" : painted && !background ? "border" : "";
      if (painted) for (const rect of el.getClientRects()) check(el, rect, "box", { cover: background, graphic });
    }
    if (svg ? !svgPainted : transparent(s.color)) continue;
    for (const node of el.childNodes) {
      if (node.nodeType !== Node.TEXT_NODE) continue;
      const text = node.textContent.replace(/\s+/g, " ").trim().slice(0, 120);
      if (!text) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const rect of range.getClientRects()) check(el, svg ? svgRect(el, rect) : rect, "text", { ownClip: true, text });
    }
  }
  const overlaps = new Map();
  const compare = (text, other, kind) => {
    if (text.el === other.el) return;
    if (kind === "text" && (text.el.contains(other.el) || other.el.contains(text.el))) return;
    const a = text.rect, b = other.rect;
    const left = Math.max(a.left, b.left), top = Math.max(a.top, b.top);
    const w = Math.min(a.right, b.right) - left, h = Math.min(a.bottom, b.bottom) - top;
    // Ignore incidental contact between font boxes and slivers along card edges.
    if (w < Math.max(4 * scaleX, Math.min(a.right - a.left, b.right - b.left) / 4) ||
        h < Math.max(4 * scaleY, Math.min(a.bottom - a.top, b.bottom - b.top) / 4)) return;
    if (kind === "cover") {
      if (other.el.closest('[data-cracktro-overlap="ignore"]')) return;
      if (text.el.contains(other.el) || other.el.contains(text.el)) return;
      // Hit-test paint order, rather than assuming later DOM siblings are on top.
      const inFront = [.25, .5, .75].some(x => [.25, .5, .75].some(y => {
        const stack = document.elementsFromPoint(left + w * x, top + h * y);
        const front = stack.indexOf(other.el), back = stack.indexOf(text.el);
        return front !== -1 && back > front;
      }));
      if (!inFront) return;
    }
    const finding = { kind, selector: selector(text.el), text: text.text, otherSelector: selector(other.el),
      ...(other.text && { otherText: other.text }), width: round(w / scaleX), height: round(h / scaleY) };
    const key = JSON.stringify([kind, ...[finding.selector, finding.otherSelector].sort()]);
    const previous = overlaps.get(key);
    if (!previous || finding.width * finding.height > previous.width * previous.height) overlaps.set(key, finding);
  };
  for (const [index, text] of textRects.entries()) {
    for (let i = index + 1; i < textRects.length; i++) compare(text, textRects[i], "text");
    for (const cover of covers) compare(text, cover, "cover");
  }
  // Text crossed by a graphic: SVG marks, images, canvases, tinted boxes or frame borders that
  // paint through a text line, excluding underlines and incidental line-box contact.
  const svgRoot = el => {
    let root = el.closest?.("svg");
    while (root?.ownerSVGElement) root = root.ownerSVGElement;
    return root;
  };
  // A panel this solid hides the marks behind it, even if a little of them shows through.
  const opaque = el => el instanceof Element && alpha(style(el).backgroundColor) >= .85;
  const paints = (graphic, x, y) => {
    const r = graphic.rect;
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) return false;
    const el = graphic.el;
    if (graphic.mode === "border") {
      const s = style(el), b = el.getBoundingClientRect();
      const side = edge => parseFloat(s[`border${edge}Width`]) > 0 && s[`border${edge}Style`] !== "none" && !transparent(s[`border${edge}Color`]) ? parseFloat(s[`border${edge}Width`]) : 0;
      return x < b.left + side("Left") * scaleX || x > b.right - side("Right") * scaleX ||
        y < b.top + side("Top") * scaleY || y > b.bottom - side("Bottom") * scaleY;
    }
    if (graphic.mode !== "svg" || !(el instanceof SVGGeometryElement)) return true;
    const matrix = el.getScreenCTM?.();
    if (!matrix) return true;
    const point = new DOMPoint(x, y).matrixTransform(matrix.inverse()), s = style(el);
    return (s.fill !== "none" && !transparent(s.fill) && Number(s.fillOpacity) !== 0 && el.isPointInFill(point)) ||
      (s.stroke !== "none" && !transparent(s.stroke) && Number(s.strokeOpacity) !== 0 && el.isPointInStroke(point));
  };
  // Faint marks (panel washes, grid lines) rarely read as collisions: require visible contrast with
  // the backdrop the graphic is painted on, after its own and inherited opacity.
  const rgbaCache = new Map(), probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const rgba = color => {
    if (!rgbaCache.has(color)) {
      probe.clearRect(0, 0, 1, 1);
      probe.fillStyle = "#000";
      probe.fillStyle = color;
      probe.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data;
      rgbaCache.set(color, [r, g, b, a / 255]);
    }
    return rgbaCache.get(color);
  };
  const luminance = rgb => {
    const [r, g, b] = rgb.map(c => (c /= 255) <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
    return .2126 * r + .7152 * g + .0722 * b;
  };
  const contrast = (a, b) => {
    const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
    return (x + .05) / (y + .05);
  };
  const backdrop = el => {
    for (let node = el.parentElement; node; node = node.parentElement) if (opaque(node)) return rgba(style(node).backgroundColor);
    return [255, 255, 255, 1];
  };
  const visibleContrast = graphic => {
    const el = graphic.el, s = style(el);
    if (graphic.mode === "rect" && /^(IMG|VIDEO|CANVAS|OBJECT|EMBED)$/.test(el.tagName)) return Infinity;
    let opacity = 1;
    for (let node = el; node && node !== stage; node = node.parentElement) opacity *= Number(style(node).opacity);
    const paints = graphic.mode === "svg" ? [[s.fill, s.fillOpacity], [s.stroke, s.strokeOpacity]].filter(([c]) => c !== "none")
      : graphic.mode === "rect" ? [[s.backgroundColor, 1]]
      : ["Top", "Right", "Bottom", "Left"].map(edge => [s[`border${edge}Color`], 1]);
    // Gradients and patterns (url(...)) cannot be resolved to one colour; treat them as visible.
    if (graphic.mode === "svg" && paints.some(([c]) => c.startsWith("url("))) return Infinity;
    if (graphic.mode === "rect" && s.backgroundImage !== "none") return Infinity;
    const base = backdrop(el);
    return Math.max(1, ...paints.map(([color, extra]) => {
      const [r, g, b, a] = rgba(color), k = a * Number(extra) * opacity;
      return contrast(base, [r, g, b].map((c, i) => c * k + base[i] * (1 - k)));
    }));
  };
  const crossings = new Map();
  const cross = (text, graphic) => {
    if (graphic.el.contains(text.el) || text.el.contains(graphic.el) || graphic.el.closest('[data-cracktro-overlap="ignore"]')) return;
    const root = svgRoot(text.el);
    if (root && root === svgRoot(graphic.el)) return;
    const t = text.rect, g = graphic.rect, h = t.bottom - t.top;
    const border = graphic.mode === "border";
    const top = t.top + h * .3, bottom = t.bottom - h * .3;
    const upperLimit = border ? t.top + h * .2 : top;
    if (g.right <= t.left || g.left >= t.right || g.bottom <= upperLimit || g.top >= bottom) return;
    const dx = Math.max(2 * scaleX, (t.right - t.left) / 160), dy = Math.max(scaleY, (bottom - top) / 12);
    const hits = [];
    let total = 0;
    const sampleRow = y => {
      for (let x = t.left + dx / 2; x < t.right; x += dx, total++) if (paints(graphic, x, y)) hits.push([x, y]);
    };
    for (let y = top; y <= bottom + .01; y += dy) sampleRow(y);
    // A thin divider can fall between rows or cross capitals above the middle band.
    if (border && hits.length < 8) {
      const box = graphic.el.getBoundingClientRect(), s = style(graphic.el);
      for (const edge of ["Top", "Bottom"]) {
        const thickness = parseFloat(s[`border${edge}Width`]) * scaleY;
        if (!thickness || transparent(s[`border${edge}Color`])) continue;
        const y = edge === "Top" ? box.top + thickness / 2 : box.bottom - thickness / 2;
        if (y >= upperLimit && y <= bottom) sampleRow(y);
      }
    }
    if (hits.length < 8 || visibleContrast(graphic) < 1.5) return;
    // The text's own panel hides the graphic unless hit testing shows the graphic above it; panels
    // and graphics that ignore pointer events are judged by the panel alone.
    let panel = null;
    for (let node = text.el; node && node !== slide && !panel; node = node.parentElement) if (opaque(node) && !node.contains(graphic.el)) panel = node;
    let visible = false, front = false, tested = false;
    for (let i = 0; i < 5; i++) {
      const [x, y] = hits[Math.floor((hits.length - 1) * i / 4)];
      const stack = document.elementsFromPoint(x, y), gi = stack.indexOf(graphic.el);
      if (gi === -1) continue;
      tested = true;
      if (stack.slice(0, gi).some(opaque)) continue;
      if (panel && !(stack.indexOf(panel) > gi)) continue;
      visible = true;
      const ti = stack.indexOf(text.el);
      if (ti > gi) front = true;
    }
    if (!tested) visible = !panel;
    if (!visible) return;
    // A label sitting wholly on a shape, photo or plate is deliberate; text crossing its edge is not.
    if (hits.length >= total * .98 && (!front || graphic.cover)) return;
    if (graphic.cover && overlaps.has(JSON.stringify(["cover", ...[selector(text.el), selector(graphic.el)].sort()]))) return;
    const xs = hits.map(p => p[0]), ys = hits.map(p => p[1]);
    const finding = { kind: "graphic", selector: selector(text.el), text: text.text, otherSelector: selector(graphic.el),
      width: round((Math.max(...xs) - Math.min(...xs) + dx) / scaleX), height: round((Math.max(...ys) - Math.min(...ys) + dy) / scaleY) };
    const key = JSON.stringify([finding.selector, selector(svgRoot(graphic.el) || graphic.el)]);
    const previous = crossings.get(key);
    if (!previous || finding.width * finding.height > previous.width * previous.height) crossings.set(key, finding);
  };
  for (const text of textRects) for (const graphic of graphics) cross(text, graphic);
  for (const finding of crossings.values()) overlaps.set(JSON.stringify(["graphic", finding.selector, finding.otherSelector]), finding);
  return { stage: { width, height }, findings: [...findings.values()], overlaps: [...overlaps.values()], bleeds: [...bleeds.values()] };
}

export function formatOverflowDetail(kind, f, tolerance) {
  if (kind === "IMAGE") return `${f.id} — ${f.message}`;
  if (kind === "OVERLAP") {
    const relation = { cover: "covered by", graphic: "crossed by graphic" }[f.kind] || "overlaps";
    return `${f.selector} ${JSON.stringify(f.text)} ${relation} ${f.otherSelector}${f.otherText ? ` ${JSON.stringify(f.otherText)}` : ""} (${f.width}x${f.height} stage px)`;
  }
  const edges = Object.entries(f.overflow).filter(([, n]) => n > 0 && (kind === "BLEED" || n >= tolerance)).map(([edge, n]) => `${edge} ${n}px`).join(", ");
  if (kind === "BLEED") return `${f.selector} ${JSON.stringify(f.text)} escapes its box ${f.boxSelector} (${edges})`;
  return `${f.selector} (${edges})${f.text ? ` — ${JSON.stringify(f.text)}` : ""}`;
}

export async function checkOverflow(page, slides, { timeout = 10000, maxSteps = 1000, tolerance = 1, log = console.log } = {}) {
  if (!Number.isFinite(tolerance) || tolerance < 0) throw new Error("tolerance must be a finite nonnegative number.");
  const report = { slides: slides.length, frames: 0, tolerance, findings: [], overlaps: [], bleeds: [], images: [] };
  dbg("checking %d slides (tolerance %s, timeout %dms, max-steps %d)", slides.length, tolerance, timeout, maxSteps);
  const checkStarted = Date.now();
  report.frames = await walkSlides(page, slides, { timeout, maxSteps, async visit({ slide, step }) {
    const frameStarted = Date.now();
    await page.evaluate(async timeout => {
      let timer;
      try {
        const images = [...document.querySelectorAll(".stage .slide.active img")].filter(img =>
          (img.closest("[data-ct-image]") || !img.closest('[data-cracktro-overflow="ignore"]')) &&
          (!img.checkVisibility || img.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true, contentVisibilityAuto: true })));
        await Promise.race([
          Promise.all([document.fonts.ready, ...images.map(img => img.decode())]),
          new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("Timed out waiting for slide fonts/images.")), timeout); }),
        ]);
      } finally { clearTimeout(timer); }
    }, timeout).catch(error => {
      dbg("slide %s step %d: fonts/images not ready after %dms: %s", slide.id, step, Date.now() - frameStarted, error.name);
      throw error;
    });
    const settled = Date.now();
    const result = await page.evaluate(inspectOverflow, { tolerance });
    const images = await page.evaluate(inspectImages);
    dbg("slide %s step %d: fonts/images ready in %dms, inspected in %dms: %d overflow, %d overlap, %d bleed, %d image",
      slide.id, step, settled - frameStarted, Date.now() - settled, result.findings.length, result.overlaps.length, result.bleeds?.length || 0, images.length);
    for (const image of images) {
      report.images.push({ slide: slide.id, index: slide.index, step, ...image });
      log(`IMAGE ${slide.id} step ${step}: ${formatOverflowDetail("IMAGE", image, tolerance)}`);
    }
    for (const finding of result.findings) {
      report.findings.push({ slide: slide.id, index: slide.index, step, stage: result.stage, ...finding });
      log(`OVERFLOW ${slide.id} step ${step}: ${formatOverflowDetail("OVERFLOW", finding, tolerance)}`);
    }
    for (const overlap of result.overlaps) {
      report.overlaps.push({ slide: slide.id, index: slide.index, step, stage: result.stage, ...overlap });
      log(`OVERLAP ${slide.id} step ${step}: ${formatOverflowDetail("OVERLAP", overlap, tolerance)}`);
    }
    for (const bleed of result.bleeds || []) {
      report.bleeds.push({ slide: slide.id, index: slide.index, step, stage: result.stage, ...bleed });
      log(`BLEED ${slide.id} step ${step}: ${formatOverflowDetail("BLEED", bleed, tolerance)}`);
    }
    if (!result.findings.length && !result.overlaps.length && !result.bleeds?.length && !images.length) log(`OK ${slide.id} step ${step}`);
  } });
  dbg("checked %d frames over %d slides in %dms", report.frames, report.slides, Date.now() - checkStarted);
  log(`${report.findings.length || report.overlaps.length || report.bleeds.length || report.images.length ? "FAIL" : "PASS"}: ${report.findings.length} overflow finding(s), ${report.overlaps.length} text overlap finding(s), ${report.bleeds.length} text bleed finding(s), ${report.images.length} image finding(s), ${report.frames} frame(s), ${report.slides} slide(s); overflow tolerance ${tolerance} stage px`);
  return report;
}

export async function verifyOverflow({ timeout = 10000, maxSteps = 1000, tolerance = 1, json, log = console.log, ...options }) {
  dbg("verifying overflow: %d requested ids, JSON report %s", options.ids?.length || 0, json ? "requested" : "off");
  const report = await withDeckPage({ ...options, timeout }, (page, slides) => checkOverflow(page, slides, { timeout, maxSteps, tolerance, log }));
  if (json) {
    dbg("writing JSON report to %s", resolve(json));
    await mkdir(dirname(resolve(json)), { recursive: true });
    await writeFile(json, JSON.stringify(report, null, 2) + "\n");
  }
  return report;
}

export async function run(args = process.argv.slice(2), log = console.log, { chromium } = {}) {
  const options = parseCLI(args);
  if (options.help) { log(HELP); return 0; }
  dbg(() => ["opening %s%s", new URL(options.url).host, new URL(options.url).pathname]);
  const report = await verifyOverflow({ ...options, chromium, log });
  const code = report.findings.length || report.overlaps.length || report.bleeds?.length || report.images.length ? 1 : 0;
  dbg("exit code %d", code);
  return code;
}

if (isMain(import.meta.url)) {
  try { process.exitCode = await run(); }
  catch (error) { dbg("aborted: %s", error.name); console.error(`cracktro overflow: ${error.message}`); process.exitCode = 2; }
}
