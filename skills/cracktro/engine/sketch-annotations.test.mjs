import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { findChrome, serve } from "../perf/perf.mjs";
import { annotate } from "./sketch-annotations.js";

function element(name) {
  return {
    name, attrs: {}, children: [], ownerDocument: { createElementNS: (_, tag) => element(tag) },
    append(node) { this.children.push(node); node.parent = this; },
    replaceChildren() { this.children.length = 0; },
    remove() { this.parent.children = this.parent.children.filter(node => node !== this); },
    setAttribute(key, value) { this.attrs[key] = String(value); },
    removeAttribute(key) { delete this.attrs[key]; },
  };
}

test("a note can seek, disappear with its target and remount without accumulating strokes", () => {
  const svg = element("svg");
  const spec = {
    id: "queue", kind: "callout", text: "<limit>", target: f => f.point,
    progress: "--ink", opacity: f => f.alpha, to: { x: 100, y: 10 },
  };
  const frame = { point: { x: 30, y: 60 }, values: { "--ink": .25 }, alpha: .7 };
  const note = annotate(svg, spec);
  note.render(frame);
  const path = note.el.children[0], d = path.attrs.d;
  assert.equal(note.el.attrs["stroke-dashoffset"], "0.75");
  assert.equal(note.el.attrs.opacity, "0.7");
  assert.equal(note.el.children.at(-1).textContent, "<limit>");
  note.render({ ...frame, values: { "--ink": 1 } });
  assert.equal(note.el.children[0], path);
  note.render({ ...frame, point: [50, 40] });
  assert.notEqual(note.el.children[0].attrs.d, d);
  note.render({ ...frame, point: null });
  assert.equal(note.el.attrs.display, "none");
  note.render(frame);
  assert.equal(note.el.attrs.display, undefined);
  assert.equal(note.el.children[0].attrs.d, d);
  note.destroy();
  note.render(frame);
  assert.equal(svg.children.length, 0);
  const next = annotate(svg, spec);
  next.render(frame);
  assert.equal(next.el.children[0].attrs.d, d);
});

test("arrows meet both bounds, not the centers of the labels", () => {
  const arrow = annotate(element("svg"), {
    id: "flow", kind: "arrow", padding: 5, roughness: 0,
    target: { x: 0, y: 5, width: 40, height: 10 },
    to: f => f.destination,
  });
  arrow.render({ destination: { x: 80, y: 0, width: 20, height: 20 } });
  assert.match(arrow.el.children[0].attrs.d, /^M45 10L75 10M/);
  arrow.render({ destination: null });
  assert.equal(arrow.el.attrs.display, "none");
});

function sample(kind, options = {}) {
  const note = annotate(element("svg"), {
    id: kind, kind, target: { x: 20, y: 40, width: 40, height: 20 },
    padding: 0, roughness: 0, ...options,
  });
  note.render();
  return note.el.children;
}

test("a comparison arches between the same points as a straight connector", () => {
  const points = { target: [10, 80], to: [70, 80] };
  assert.equal(sample("connector", points)[0].attrs.d, "M10 80L70 80");
  const [arc, label] = sample("comparison", { ...points, bend: 30, text: "Δ" });
  assert.equal(arc.attrs.d, "M10 80Q40 50 70 80");
  assert.equal(label.attrs.x, "40");
  assert.ok(+label.attrs.y < 65);
});

test("measurements span the target; uncertainty caps are perpendicular to the interval", () => {
  const [span, left, right] = sample("measurement");
  assert.equal(span.attrs.d, "M20 40L60 40");
  assert.match(left.attrs.d, /^M20 \d+L20 /);
  assert.match(right.attrs.d, /^M60 \d+L60 /);
  const [interval, top, bottom, midpoint] = sample("uncertainty");
  assert.equal(interval.attrs.d, "M40 40L40 60");
  assert.match(top.attrs.d, / 40L\d+ 40$/);
  assert.match(bottom.attrs.d, / 60L\d+ 60$/);
  assert.match(midpoint.attrs.d, /^M\d+ 50a/);
});

test("editorial marks distinguish emphasis, replacement and acknowledgement", () => {
  const [highlight] = sample("highlight");
  assert.equal(highlight.attrs.d, "M20 50L60 50");
  assert.equal(highlight.attrs["stroke-width"], "20");
  assert.ok(+highlight.attrs.opacity < 1);
  const [strike, caret, replacement] = sample("correction", { text: "correct" });
  assert.equal(strike.attrs.d, sample("strike")[0].attrs.d);
  assert.match(caret.attrs.d, /^M\S+ \S+L\S+ \S+L/);
  assert.equal(replacement.textContent, "correct");
  assert.ok(+replacement.attrs.y < 40);
  const [leader, note] = sample("margin", { text: "why" });
  assert.match(leader.attrs.d, /^M60 50L/);
  assert.ok(+note.attrs.x > 60);
  const [l, r] = sample("bracket");
  assert.match(l.attrs.d, /L20 40L20 60/);
  assert.match(r.attrs.d, /L60 40L60 60/);
  assert.notEqual(sample("check")[0].attrs.d, sample("cross")[0].attrs.d);
});

test("@browser: annotations track reflow, nested scales and projected CSS points", { timeout: 15000 }, async t => {
  const { chromium } = await import("playwright").catch(error => {
    if (error.code !== "ERR_MODULE_NOT_FOUND") throw error;
    return {};
  });
  const chrome = findChrome(chromium?.executablePath());
  if (!chromium || !chrome) return t.skip("Playwright and Chromium required");
  const server = await serve(fileURLToPath(new URL("./", import.meta.url)));
  t.after(() => server.close());
  const browser = await chromium.launch({ executablePath: chrome });
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/sketch-annotations.js`);
  await page.setContent(`<main style="transform:scale(.75);transform-origin:left top">
    <code style="position:absolute;left:60px;top:40px;width:200px;font:16px monospace">one two three four</code>
    <canvas style="position:absolute;left:80px;top:20px;width:200px;height:100px"></canvas>
    <svg viewBox="0 0 200 100" width="400" height="200">
      <g><rect x="15" y="30" width="20" height="10" /></g>
    </svg></main>`);
  const results = await page.evaluate(async () => {
    const { annotate } = await import("./sketch-annotations.js");
    const svg = document.querySelector("svg"), target = document.querySelector("code");
    const range = document.createRange();
    range.selectNodeContents(target);
    const make = (kind, target, padding = 0) => {
      const note = annotate(svg, { id: kind, kind, target, roughness: 0, padding });
      note.render();
      return note;
    };
    const box = make("box", target), underline = make("underline", range);
    const host = document.querySelector("canvas"), mark = svg.querySelector("rect");
    const point = make("circle", f => ({ host, point: f.camera }), 5);
    point.render({ camera: [30, 60] });
    const diagram = make("box", mark);
    const { x, y, width } = box.el.getBBox();
    const firstLines = underline.el.children.length;
    const projection = point.el.getBBox();
    point.render({ camera: [50, 20], capture: true });
    const moved = point.el.getBBox();
    point.render({ camera: null });
    const hidden = point.el.getAttribute("display");
    target.style.width = "80px";
    mark.parentElement.setAttribute("transform", "translate(50 10)");
    await new Promise(resolve => {
      const observer = new MutationObserver(() => {
        if (underline.el.children.length === firstLines) return;
        observer.disconnect();
        resolve();
      });
      observer.observe(underline.el, { childList: true });
    });
    const after = { width: box.el.getBBox().width, lines: underline.el.children.length,
      diagramX: diagram.el.getBBox().x };
    const lines = range.getClientRects().length;
    for (const note of [box, underline, point, diagram]) note.destroy();
    return { x, y, width, firstLines, after, lines, empty: !svg.querySelector("[data-annotation]"),
      hidden, moved: [moved.x + moved.width / 2, moved.y + moved.height / 2],
      projected: [projection.x + projection.width / 2, projection.y + projection.height / 2] };
  });
  assert.deepEqual(results, {
    x: 30, y: 20, width: 100, firstLines: 1, lines: results.lines,
    after: { width: 40, lines: results.lines, diagramX: 65 }, empty: true,
    hidden: "none", moved: [65, 20], projected: [55, 40],
  });
  assert.ok(results.lines > 1);
});
