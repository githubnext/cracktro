import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { gradeImage, IMAGE_CRITERIA } from "../../story/image-quality.mjs";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");

test("the example renders exactly the registered images in each scene, retaining the stepped frame", async () => {
  const manifest = JSON.parse(read("images.json"));
  const scripts = [...read("index.html").matchAll(/<script type="module" src="([^"]+)"/g)].map(m => m[1]);
  const calls = {};
  const slides = [];
  globalThis.window = { CracktroDeck: {
    slide: module => slides.push(module),
    stepper: (n, { el }) => ({ next() { el.dataset.step = n; } }),
    image(id, frame) {
      (calls[id] ??= []).push(current);
      assert.ok(frame.width > 0 && frame.height > 0);
      return { id, frame };
    },
  } };
  let current;
  const node = (tag, attrs, ...children) => ({ tag, attrs, children, dataset: {}, append(...more) { children.push(...more); } });
  try {
    assert.ok(scripts.indexOf("images.js") > 0 && scripts.indexOf("images.js") < scripts.findIndex(s => s.startsWith("deck/")));
    await import("./deck/night-shift.js");
    await import("./deck/bottleneck.js");
    await import("./deck/parcel-detail.js");
    await import("./deck/flow.js");
    await import("./deck/dispatch.js");
    await import("./deck/takeaway.js");
    assert.deepEqual(scripts.filter(s => s.startsWith("deck/")), slides.map(s => `deck/${s.id}.js`));
    for (const slide of slides) {
      current = slide.id;
      const built = slide.build({ h: node, s: node, stepper: window.CracktroDeck.stepper });
      if (current === "parcel-detail") {
        const frame = built.el.children[0];
        built.next();
        assert.equal(built.el.children[0], frame);
      }
    }
    assert.deepEqual(calls, Object.fromEntries(manifest.assets.map(a => [a.id, a.slides])));
    assert.equal(slides.at(-1).id, "takeaway");
  } finally {
    delete globalThis.window;
  }
});

test("negative editorial fixtures veto publication even with perfect numerical scores", () => {
  for (const { blocker, why } of JSON.parse(read("negative-reviews.json"))) {
    const review = gradeImage({
      producer: "fixture author", reviewer: "fixture reviewer", why, rendered: ["synthetic test case"],
      scores: Object.fromEntries(IMAGE_CRITERIA.map(k => [k, 3])), blockers: [blocker],
    });
    assert.equal(review.pass, false);
    assert.deepEqual(review.errors, [blocker]);
  }
});
