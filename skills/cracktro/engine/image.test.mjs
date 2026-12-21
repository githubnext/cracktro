import assert from "node:assert/strict";
import { test } from "node:test";

// Load the real classic script, stubbing only the DOM used before create().
const element = tag => ({
  tag, children: [], style: {},
  setAttribute(name, value) { this[name] = value; },
  append(...children) { this.children.push(...children); },
  addEventListener() {},
});
Object.assign(globalThis, {
  window: {},
  location: new URL("https://deck.test/"),
  document: { createElement: element, createElementNS: (_, tag) => element(tag) },
  matchMedia: () => ({ matches: false, addEventListener() {} }),
  MutationObserver: class { observe() {} },
});
await import("./runtime.js");
const { image } = window.CracktroDeck;
const asset = { id: "plate", source: "authentic", width: 800, height: 400, path: "art/plate.png", alt: "A red square beside a green square" };
const frame = { width: 200, height: 200 };

test("an omitted edge follows the selected source crop, not the uncropped ratio", () => {
  window.CracktroImages = { assets: [asset] };
  assert.match(image("plate").style, /width:800px;height:400px/);
  assert.match(image("plate", { width: 360, crop: [0, 0, .5, 1] }).style, /width:360px;height:360px/);
});

test("cover centers a focal point within the crop and keeps a safe subject in view", () => {
  window.CracktroImages = { assets: [asset] };
  const node = image("plate", { ...frame, focal: [1, .5], safe: [.375, .25, .5, .5] });
  assert.equal(node["data-ct-image"], "plate");
  const [picture] = node.children[0].children;
  assert.equal(picture.src, asset.path);
  assert.equal(picture.alt, asset.alt);
  assert.match(picture.style, /left:-150px;top:0px;width:400px;height:200px/);
  assert.throws(() => image("plate", { ...frame, safe: [0, 0, .75, 1] }), /safe area/);
});

test("contain clips the selected region before centering it with gutters", () => {
  window.CracktroImages = { assets: [asset] };
  const [clip] = image("plate", { ...frame, fit: "contain", crop: [.25, .25, .5, .5] }).children;
  assert.match(clip.style, /left:0px;top:50px;width:200px;height:100px/);
  assert.match(clip.children[0].style, /left:-100px;top:-50px;width:400px;height:200px/);
});

test("unresolved provenance, nonlocal paths, invalid framing and undersized AI disclosures fail before loading", () => {
  window.CracktroImages = { assets: [asset] };
  assert.throws(() => image("missing", frame), /unknown asset/);
  for (const bad of [{ width: 0 }, { fit: "fill" }, { focal: [NaN, 0] }, { safe: [0, 0, 1, 2] }, { crop: [0, 0, 0, 1] }])
    assert.throws(() => image("plate", { ...frame, ...bad }), /CracktroDeck.image/);
  for (const bad of [{ path: "https://example.org/x.png" }, { path: "../x.png" }, { source: "unknown" }, { alt: " " }]) {
    window.CracktroImages = { assets: [{ ...asset, ...bad }] };
    assert.throws(() => image("plate", frame), /path|source|alt/);
  }
  window.CracktroImages = { assets: [{ ...asset, source: "generated" }] };
  assert.throws(() => image("plate", { ...frame, width: 40, disclosure: false }), /disclosure/);
});
